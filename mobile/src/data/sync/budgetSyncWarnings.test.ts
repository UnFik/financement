import { randomUUID } from 'node:crypto';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { saveRecord } from '@/data/records/recordRepository';
import { saveStartDay } from '@/data/budgets/startDay';
import { rupiah } from '@/domain/money';
import { checkPassword } from './listSteps';
import { stopSync } from './signOut';
import { takeSyncWarnings } from './syncWarnings';
import { categoryOf, move, setLimit, spendIn, type Name } from '@/test/sync/budgets';
import { noConnection } from '@/test/sync/network';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const whole = (amount: number) => amount / rupiah(1).amount;

async function pair(name: Name) {
  const made = await team.pair();
  const { first, second } = made;
  for (const phone of [first, second]) phone.context.setNow('2026-12-21T10:00:00+07:00');
  const wallet = await first.addWallet('Tunai', 5_000_000);
  await setLimit(first, name, 1_000_000);
  await mustSync(first, second);
  return { ...made, wallet };
}

async function budgetOf(phone: Phone, name: Name) {
  const { budgets } = await getPeriodBudgets(phone.context);
  const { use } = budgets.find(({ category }) => category.id === categoryOf(phone, name))!;
  return { used: whole(use.used.amount), limit: whole(use.limit.amount) };
}

const shownBy = (phone: Phone) =>
  takeSyncWarnings(phone.context).map(({ threshold, use }) => ({
    threshold,
    left: whole(use.limit.amount - use.used.amount),
  }));

async function save(phone: Phone, walletId: string, name: Name, value: number) {
  const input = { id: randomUUID(), walletId, name: `Belanja ${name}`, amount: rupiah(value) };
  const expense = phone.fixtures.expense({ ...input, categoryId: categoryOf(phone, name) });
  const { warnings } = await saveRecord(phone.context, expense);
  return warnings;
}

const warningsOn = (phone: Phone) => phone.count('budget_warnings');

async function expectSameOnTheTwo(first: Phone, second: Phone, name: Name) {
  expect(await budgetOf(second, name)).toEqual(await budgetOf(first, name));
  expect(await warningsOn(second)).toBe(await warningsOn(first));
}

describe('a warning is not repeated on the other phone', () => {
  it('ANG-8: gives no warning for one that the other phone already gave', async () => {
    const { first, second, wallet } = await pair('fun');
    await spendIn(first, wallet, 'fun', 800_000);
    await mustSync(first, second);
    expect(shownBy(second)).toEqual([]);
    expect(await save(second, wallet, 'fun', 20_000)).toEqual([]);
    await mustSync(second, first);
    expect(shownBy(first)).toEqual([]);
    await expectSameOnTheTwo(first, second, 'fun');
    expect(await warningsOn(first)).toBe(1);
  });

  it('ANG-2: warns once when only the sum of the two phones passes the threshold', async () => {
    const { first, second, wallet } = await pair('fun');
    await spendIn(first, wallet, 'fun', 500_000);
    await spendIn(second, wallet, 'fun', 350_000);
    await mustSync(second);
    expect(shownBy(second)).toEqual([]);
    await mustSync(first);
    expect(shownBy(first)).toEqual([{ threshold: 80, left: 150_000 }]);
    expect(await first.unsent()).toBe(0);
    await mustSync(second);
    expect(shownBy(second)).toEqual([]);
    await expectSameOnTheTwo(first, second, 'fun');
    expect(await warningsOn(second)).toBe(1);
  });

  it('ANG-8: gives no warning again after a move on the other phone', async () => {
    const { first, second, wallet } = await pair('travel');
    await setLimit(first, 'food', 100_000);
    await spendIn(first, wallet, 'food', 240_000);
    await spendIn(first, wallet, 'travel', 720_000);
    await mustSync(first, second);
    await move(first, 'travel', 140_000);
    await mustSync(first, second);
    expect(shownBy(second)).toEqual([]);
    const before = await warningsOn(second);
    expect(await save(second, wallet, 'travel', 40_000)).toEqual([]);
    expect(await warningsOn(second)).toBe(before);
    await mustSync(second, first);
    expect(shownBy(first)).toEqual([]);
    expect(await budgetOf(first, 'travel')).toEqual({ used: 760_000, limit: 860_000 });
    await expectSameOnTheTwo(first, second, 'travel');
  });

  it.each([
    ['2026-12-21', 25, '2026-12-10'],
    ['2026-12-30', 25, '2026-12-28'],
    ['2026-12-30', 28, '2026-12-29'],
    ['2026-12-21', 25, '2026-12-21'],
  ])(
    'ANG-7: on %s, gives no warning on the phone that gets the start day %s',
    async (today, startDay, date) => {
      const { first, second, wallet } = await pair('food');
      for (const phone of [first, second]) phone.context.setNow(`${today}T10:00:00+07:00`);
      await first.spend(wallet, 'Besar', 1_530_000, {
        date: date as never,
        categoryId: categoryOf(first, 'food'),
      });
      await mustSync(first, second);
      shownBy(second);
      const before = await warningsOn(second);
      await saveStartDay(first.context, startDay);
      await mustSync(first, second);
      expect(shownBy(second)).toEqual([]);
      expect(await warningsOn(second)).toBe(before);
    },
  );

  it('ANG-2: warns for a new record that comes with a new start day', async () => {
    const { first, second, wallet } = await pair('fun');
    for (const phone of [first, second]) phone.context.setNow('2026-12-30T10:00:00+07:00');
    const today = { date: '2026-12-30' as never, categoryId: categoryOf(first, 'fun') };
    await setLimit(first, 'fun', 1_000_000);
    await mustSync(first, second);
    await second.spend(wallet, 'Dua', 500_000, today);
    await saveStartDay(first.context, 28);
    await first.spend(wallet, 'Satu', 350_000, today);
    await mustSync(first);
    await mustSync(second);
    expect(shownBy(second)).toEqual([{ threshold: 80, left: 150_000 }]);
  });

  it('SINK-6: keeps the warnings of a sync that fails for the next sync', async () => {
    const { first, second, wallet } = await pair('fun');
    await spendIn(first, wallet, 'fun', 500_000);
    await spendIn(second, wallet, 'fun', 350_000);
    await mustSync(second);
    team.network.on('POST /v1/copy/changes', noConnection);
    expect(await first.sync()).toMatchObject({ code: 'failed' });
    expect(shownBy(first)).toEqual([]);
    expect(await first.count("settings WHERE key = 'syncBudgetsBefore'")).toBe(1);
    team.network.goOnline();
    await mustSync(first);
    expect(shownBy(first)).toEqual([{ threshold: 80, left: 150_000 }]);
    expect(await first.count("settings WHERE key = 'syncBudgetsBefore'")).toBe(0);
  });

  it('ANG-2: warns in the new period after a sync that failed in the old one', async () => {
    const { first, second, wallet } = await pair('fun');
    await spendIn(first, wallet, 'fun', 900_000);
    await mustSync(first, second);
    await spendIn(second, wallet, 'fun', 10_000);
    await mustSync(second);
    await spendIn(first, wallet, 'fun', 1_000);
    team.network.on('POST /v1/copy/changes', noConnection);
    expect(await first.sync()).toMatchObject({ code: 'failed' });
    team.network.goOnline();
    for (const phone of [first, second]) phone.context.setNow('2027-01-05T10:00:00+07:00');
    await setLimit(first, 'fun', 1_000_000);
    const january = { date: '2027-01-05' as never, categoryId: categoryOf(first, 'fun') };
    await first.spend(wallet, 'Satu', 500_000, january);
    await second.spend(wallet, 'Dua', 350_000, january);
    await mustSync(second);
    await mustSync(first);
    expect(await budgetOf(first, 'fun')).toEqual({ used: 850_000, limit: 1_000_000 });
    expect(shownBy(first)).toEqual([{ threshold: 80, left: 150_000 }]);
  });

  it('SINK-10: forgets the amounts of a failed sync when the phone stops the sync', async () => {
    const { first, wallet, credentials } = await pair('fun');
    await spendIn(first, wallet, 'fun', 500_000);
    team.network.on('POST /v1/copy/changes', noConnection);
    expect(await first.sync()).toMatchObject({ code: 'failed' });
    team.network.goOnline();
    const { password } = credentials;
    const permission = await checkPassword(first.context, { password, purpose: 'delete_copy' });
    await stopSync(first.context, permission);
    expect(await first.count("settings WHERE key = 'syncBudgetsBefore'")).toBe(0);
  });
});
