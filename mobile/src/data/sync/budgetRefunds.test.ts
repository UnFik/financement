import { randomUUID } from 'node:crypto';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { changeRefund, deleteRefund, getExpenseRefunds, saveRefund } from '@/data/records/refunds';
import { deleteRecord, removeExpiredRecords } from '@/data/records/trash';
import type { LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { listBudgetQuestions } from './budgetQuestions';
import { getSyncStatus } from './status';
import { answer, categoryOf, decisionsOf, setLimit, spendIn } from '@/test/sync/budgets';
import { balanceOf } from '@/test/sync/questions';
import { mustSync, readData, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const whole = (amount: number) => amount / rupiah(1).amount;

const at = (day: string, ...phones: readonly Phone[]) => {
  for (const phone of phones) phone.context.setNow(`${day}T10:00:00+07:00`);
};

async function pairWithExpense() {
  const made = await team.pair();
  const { first, second } = made;
  at('2026-12-21', first, second);
  const wallet = await first.addWallet('Tunai', 500_000);
  await setLimit(first, 'fun', 1_000_000);
  const expense = await spendIn(first, wallet, 'fun', 100_000);
  await mustSync(first, second);
  return { ...made, wallet, expense };
}

async function refund(phone: Phone, expenseId: string, value: number) {
  const id = randomUUID();
  await saveRefund(phone.context, {
    id,
    expenseId,
    categoryId: null,
    amount: rupiah(value),
    date: '2026-12-21' as LocalDate,
  });
  return id;
}

async function refundsOf({ context }: Phone, expenseId: string) {
  const found = await getExpenseRefunds(context, expenseId);
  return (found?.refunds ?? [])
    .map(({ amount, isCounted }) => `${whole(amount.amount)} ${isCounted ? 'counted' : 'waits'}`)
    .sort();
}

async function usedIn(phone: Phone, name: 'fun' = 'fun') {
  const { budgets } = await getPeriodBudgets(phone.context);
  const found = budgets.find(({ category }) => category.id === categoryOf(phone, name));
  return found && whole(found.use.used.amount);
}

async function stateOf(phone: Phone, wallet: string, expenseId: string) {
  return {
    refunds: await refundsOf(phone, expenseId),
    balance: await balanceOf(phone, wallet),
    used: await usedIn(phone),
    kinds: (await decisionsOf(phone)).map(({ kind }) => kind),
  };
}

async function expectSame(phones: readonly Phone[], wallet: string, expense: string) {
  const states = await Promise.all(phones.map((phone) => stateOf(phone, wallet, expense)));
  expect(states[1]).toEqual(states[0]);
  const [one, two] = await Promise.all(phones.map(readData));
  expect(two!.balances).toEqual(one!.balances);
  return states[0]!;
}

describe('no refund is lost when two phones are offline', () => {
  async function twoTooMuch() {
    const made = await pairWithExpense();
    const { first, second, expense } = made;
    const small = await refund(first, expense, 60_000);
    const large = await refund(second, expense, 70_000);
    await mustSync(second, first, second);
    return { ...made, small, large };
  }

  it('SINK-5 ANG-8: marks the later refund of two refunds that are too much', async () => {
    const { first, second, wallet, expense } = await twoTooMuch();
    expect(await expectSame([first, second], wallet, expense)).toEqual({
      refunds: ['60000 waits', '70000 counted'],
      balance: 470_000,
      used: 30_000,
      kinds: ['refunds'],
    });
    const [question] = await listBudgetQuestions(second.context);
    expect(question).toMatchObject({ kind: 'refunds', expenseId: expense });
    expect((await getSyncStatus(second.context)).budgetQuestions).toHaveLength(1);
  });

  it('SINK-6: removes the mark when the user deletes one refund', async () => {
    const { first, second, wallet, expense, small } = await twoTooMuch();
    await deleteRefund(first.context, small);
    await mustSync(first, second);
    expect(await expectSame([first, second], wallet, expense)).toEqual({
      refunds: ['70000 counted'],
      balance: 470_000,
      used: 30_000,
      kinds: [],
    });
  });

  it('SINK-6: removes the mark when the user makes one refund smaller', async () => {
    const { first, second, wallet, expense, small } = await twoTooMuch();
    const change = { id: small, amount: rupiah(30_000), date: '2026-12-21' as LocalDate };
    await changeRefund(second.context, change);
    await mustSync(second, first);
    expect(await expectSame([first, second], wallet, expense)).toEqual({
      refunds: ['30000 counted', '70000 counted'],
      balance: 500_000,
      used: 0,
      kinds: [],
    });
  });

  it('SINK-5: counts two refunds that fit and asks nothing', async () => {
    const { first, second, wallet, expense } = await pairWithExpense();
    await refund(first, expense, 40_000);
    await refund(second, expense, 60_000);
    await mustSync(second, first, second);
    expect(await expectSame([first, second], wallet, expense)).toEqual({
      refunds: ['40000 counted', '60000 counted'],
      balance: 500_000,
      used: 0,
      kinds: [],
    });
  });

  it('ANG-8: counts by the new places after a restore of the server', async () => {
    const { first, second, wallet, expense } = await pairWithExpense();
    await team.server.makeBackup();
    await refund(first, expense, 60_000);
    await refund(second, expense, 70_000);
    await mustSync(second, first, second);
    expect(await refundsOf(first, expense)).toEqual(['60000 waits', '70000 counted']);
    await team.server.restore();
    await mustSync(first, second, first);
    expect(await expectSame([first, second], wallet, expense)).toEqual({
      refunds: ['60000 counted', '70000 waits'],
      balance: 460_000,
      used: 40_000,
      kinds: ['refunds'],
    });
  });

  describe.each(['A', 'B'])('a refund against the deletion of the expense, %s first', (order) => {
    async function conflict() {
      const made = await pairWithExpense();
      const { first, second, expense } = made;
      await refund(first, expense, 40_000);
      await deleteRecord(second.context, expense);
      const phones = order === 'A' ? [first, second] : [second, first];
      await mustSync(...phones, phones[0]!);
      return made;
    }

    it('SINK-5: shows the two and asks one question', async () => {
      const { first, second, wallet, expense } = await conflict();
      expect(await expectSame([first, second], wallet, expense)).toEqual({
        refunds: ['40000 counted'],
        balance: 440_000,
        used: 60_000,
        kinds: ['refunded_deletion'],
      });
      at('2027-02-01', first);
      await removeExpiredRecords(first.context);
      expect(await first.count('refunds WHERE deleted_at IS NULL')).toBe(1);
      expect(await decisionsOf(first)).toHaveLength(1);
    });

    it('SINK-6: restores the expense when the user keeps the two', async () => {
      const { first, second, wallet, expense } = await conflict();
      expect(await answer(first, 'keep')).toMatchObject({ result: 'saved' });
      await mustSync(first, second);
      expect(await expectSame([first, second], wallet, expense)).toEqual({
        refunds: ['40000 counted'],
        balance: 440_000,
        used: 60_000,
        kinds: [],
      });
      expect(await second.count('records WHERE deleted_at IS NOT NULL')).toBe(0);
    });

    it('SINK-6: deletes the refunds when the user deletes the two', async () => {
      const { first, second, wallet, expense } = await conflict();
      await answer(second, 'delete');
      await mustSync(second, first);
      expect(await expectSame([first, second], wallet, expense)).toEqual({
        refunds: [],
        balance: 500_000,
        used: 0,
        kinds: [],
      });
      expect(await first.count('refunds WHERE deleted_at IS NULL')).toBe(0);
    });
  });

  it('SINK-6: asks which of two changes of one refund to keep', async () => {
    const { first, second, wallet, expense } = await pairWithExpense();
    const id = await refund(first, expense, 40_000);
    await mustSync(first, second);
    const date = '2026-12-21' as LocalDate;
    await changeRefund(first.context, { id, amount: rupiah(30_000), date });
    await changeRefund(second.context, { id, amount: rupiah(20_000), date });
    await mustSync(second, first, second);
    expect((await expectSame([first, second], wallet, expense)).kinds).toEqual(['refund']);
    expect(await answer(first, '30000')).toMatchObject({ result: 'saved' });
    await mustSync(first, second);
    expect(await expectSame([first, second], wallet, expense)).toEqual({
      refunds: ['30000 counted'],
      balance: 430_000,
      used: 70_000,
      kinds: [],
    });
  });

  it('SINK-5: marks a refund that is larger than the changed expense', async () => {
    const { first, second, wallet, expense } = await pairWithExpense();
    await refund(first, expense, 80_000);
    await second.change(expense, 50_000);
    await mustSync(second, first, second);
    expect(await expectSame([first, second], wallet, expense)).toEqual({
      refunds: ['80000 waits'],
      balance: 450_000,
      used: 50_000,
      kinds: ['refunds'],
    });
  });

  it('ANG-2: keeps the date of a refund when the expense gets a later date', async () => {
    const { first, second, wallet } = await pairWithExpense();
    at('2026-12-13', first, second);
    const early = { date: '2026-12-10' as LocalDate, categoryId: categoryOf(first, 'fun') };
    const expense = await first.spend(wallet, 'Sepatu', 100_000, early);
    await mustSync(first, second);
    const date = '2026-12-12' as LocalDate;
    const id = randomUUID();
    const amount = rupiah(40_000);
    await saveRefund(first.context, { id, expenseId: expense, categoryId: null, amount, date });
    await second.change(expense, 100_000, { date: '2026-12-13' as LocalDate });
    await mustSync(second, first, second);
    for (const { context } of [first, second]) {
      const found = await getExpenseRefunds(context, expense);
      expect(found?.refunds.map((it) => [it.date, it.isCounted])).toEqual([[date, true]]);
      expect(await listBudgetQuestions(context)).toEqual([]);
    }
  });
});
