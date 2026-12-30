import { randomUUID } from 'node:crypto';
import { changeBill, changeBillDue, skipBillDue } from '@/data/bills/bills';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { confirmRoutinePeriod } from '@/data/routines/confirm';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  addBill,
  billIds,
  billPair,
  categoryIds,
  electricity,
  internet,
  motor,
  pay,
  readBillData,
} from '@/test/sync/bills';
import { mustSync, readData, startTeam, type Phone } from '@/test/sync/phones';
import { chooseBillAnswer, listBillQuestions } from './billQuestions';
import { chooseVersion, listQuestions } from './questions';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const december = '2026-12' as MonthKey;
const january = '2027-01' as MonthKey;
const paidByA = '11111111-1111-4111-8111-111111111111';
const paidByB = '22222222-2222-4222-8222-222222222222';
const water = 'b1000000-0000-4000-8000-000000000008';
const waterCategory = 'c1000000-0000-4000-8000-000000000008';

async function stateOf(phone: Phone) {
  const { budgets } = await getPeriodBudgets(phone.context);
  const { balances, records } = await readData(phone);
  const questions = await listBillQuestions(phone.context);
  const versions = await listQuestions(phone.context);
  return {
    data: (await readBillData(phone)) as unknown as Record<string, Record<string, unknown>[]>,
    limits: Object.fromEntries(
      budgets.map(({ category, use }) => [
        category.name,
        { limit: use.limit.amount / 100, used: use.used.amount / 100 },
      ]),
    ),
    balances: Object.values(balances).map((amount) => Number(amount) / 100),
    records: (records as { name: string; amount: number; deleted_at: number | null }[])
      .map(({ name, amount, deleted_at }) => ({
        name,
        amount: Math.abs(amount) / 100,
        isInTrash: deleted_at !== null,
      }))
      .sort((one, two) => one.name.localeCompare(two.name) || one.amount - two.amount),
    questions: [
      ...questions.map(({ kind }) => kind),
      ...versions.map(({ item }) => `versions of ${item.type}`),
    ].sort(),
  };
}

function kept({
  data,
  limits,
  records,
  balances: _,
  ...state
}: Awaited<ReturnType<typeof stateOf>>) {
  return {
    ...state,
    data: {
      ...data,
      bills: data.bills!.map((bill) => {
        if (bill.id !== billIds.internet) return bill;
        const { terms: _, updated_at: __, ...others } = bill;
        return others;
      }),
      bill_payments: data.bill_payments!.map(({ is_counted: _, ...payment }) => payment),
    },
    records: records.map((record) => (record.name === 'Gaji' ? { ...record, amount: 0 } : record)),
    categories: Object.keys(limits).sort(),
  };
}

function internetAmount({ data }: Awaited<ReturnType<typeof stateOf>>) {
  const bill = data.bills!.find(({ id }) => id === billIds.internet)!;
  return (JSON.parse(bill.terms as string) as { amount: number }[]).at(-1)!.amount / 100;
}

const changesOnServer = async () =>
  (await team.server.read<{ total: number }>('SELECT count(*) AS total FROM changes'))[0]!.total;

const changeInternet = (phone: Phone, amount: number) =>
  changeBill(
    phone.context,
    {
      billId: billIds.internet,
      key: december,
      name: 'Internet',
      isChanging: false,
      amount: rupiah(amount),
      budget: { type: 'existing', categoryId: categoryIds.internet },
      addsToLimit: false,
      reminder: 1,
      schedule: { kind: 'monthly', day: 25 },
      payments: null,
    },
    builtInIcons,
  );

const confirmSalary = (phone: Phone, amount: number) =>
  confirmRoutinePeriod(phone.context, {
    routineId: billIds.salary,
    key: december,
    amount: rupiah(amount),
  });

async function changesAfterABackup() {
  const { first, second, wallet } = await billPair(team, [electricity, internet, motor]);
  const motorDue = { billId: billIds.motor, key: december };
  await pay(first, wallet, { ...motorDue, recordId: randomUUID(), amount: rupiah(200_000) });
  await mustSync(first, second);
  await team.server.makeBackup();
  const atBackup = { changes: await changesOnServer() };

  await pay(first, wallet, { recordId: paidByA });
  await pay(second, wallet, { recordId: paidByB });
  await pay(first, wallet, { ...motorDue, recordId: randomUUID(), amount: rupiah(100_000) });
  await pay(second, wallet, { ...motorDue, recordId: randomUUID(), amount: rupiah(320_000) });
  await changeInternet(first, 375_000);
  await changeInternet(second, 400_000);
  await confirmSalary(first, 4_750_000);
  await confirmSalary(second, 5_000_000);
  await skipBillDue(second.context, { billId: billIds.electricity, key: january });
  await changeBillDue(
    first.context,
    {
      billId: billIds.motor,
      key: january,
      name: 'Cicilan motor',
      date: parseLocalDate('2027-01-28'),
      amount: rupiah(630_000),
      budget: { type: 'existing', categoryId: categoryIds.motor },
      addsToLimit: false,
      reminder: 1,
    },
    builtInIcons,
  );
  await mustSync(second, first, second);
  await addBill(first, {
    ...electricity,
    id: water,
    name: 'Air',
    amount: rupiah(90_000),
    budget: { type: 'new', categoryId: waterCategory },
    schedule: { kind: 'once', date: parseLocalDate('2026-12-29') },
  });
  await mustSync(first);

  return { first, second, atBackup };
}

async function answerAll(phone: Phone) {
  for (const question of await listBillQuestions(phone.context)) {
    if (question.kind === 'versions') {
      const { item, shownId, versions } = question.question;
      const seen = versions.map(({ id }) => id);
      const answer = { kind: 'versions' as const, item, versionId: shownId, seen };
      expect(await chooseBillAnswer(phone.context, answer)).toBe('saved');
    } else if (question.kind === 'payments') {
      const seen = question.payments.map(({ recordId }) => recordId);
      const { billId, key } = question;
      const answer = { kind: 'payments' as const, billId, key, keptRecordIds: [paidByA], seen };
      expect(await chooseBillAnswer(phone.context, answer)).toBe('saved');
    } else {
      throw new Error(`No answer for ${question.kind}.`);
    }
  }
  for (const { item, shownId, versions } of await listQuestions(phone.context)) {
    const seen = versions.map(({ id }) => id);
    expect(await chooseVersion(phone.context, { item, versionId: shownId, seen })).toBe('saved');
  }
}

const byEarlyPhone = {
  A: { internet: 375_000, salary: 4_750_000, counted: paidByA },
  B: { internet: 400_000, salary: 5_000_000, counted: paidByB },
};

const paidOnce = 485_000;
const motorPaid = 620_000;

it.each(['A', 'B'] as const)(
  'SINK-21: keeps the bills of two phones after a restore, with HP %s first',
  async (early) => {
    const { first, second, atBackup } = await changesAfterABackup();
    const before = await stateOf(first);
    expect(before.data.bills).toHaveLength(4);
    expect(before.data.bill_payments).toHaveLength(5);
    expect(before.data.bill_dues).toHaveLength(2);
    expect(before.data.routines).toHaveLength(1);
    expect(before.questions).toEqual(['payments', 'versions', 'versions of record']);
    expect((await stateOf(second)).data.bills).toHaveLength(3);

    await team.server.restore();
    expect(await changesOnServer()).toBe(atBackup.changes);
    const order = early === 'A' ? [first, second] : [second, first];
    await mustSync(...order, ...order);

    const after = await stateOf(first);
    expect(await stateOf(second)).toEqual(after);
    expect(kept(after)).toEqual(kept(before));
    const { internet: price, salary, counted } = byEarlyPhone[early];
    expect(internetAmount(after)).toBe(price);
    expect(after.records.find(({ name }) => name === 'Gaji')!.amount).toBe(salary);
    expect(after.limits).toEqual({
      Listrik: { limit: paidOnce, used: paidOnce },
      Internet: { limit: price, used: 0 },
      'Cicilan motor': { limit: motorPaid, used: motorPaid },
      Air: { limit: 90_000, used: 0 },
    });
    expect(after.balances).toEqual([5_000_000 + salary - paidOnce - motorPaid]);
    expect(after.data.bill_payments!.find(({ record_id }) => record_id === counted)).toMatchObject({
      is_counted: 1,
    });
    expect(after.data.bill_payments!.filter(({ is_counted }) => is_counted === 1)).toHaveLength(4);
    for (const phone of [first, second]) {
      expect(await phone.unsent()).toBe(0);
      expect(await phone.problems()).toEqual([]);
      expect(await phone.count('sync_inbox')).toBe(0);
    }

    await answerAll(second);
    await mustSync(second, first);
    const answered = await stateOf(first);
    expect(await stateOf(second)).toEqual(answered);
    expect(answered.questions).toEqual([]);
    expect(answered.limits.Listrik).toEqual({ limit: paidOnce, used: paidOnce });
    expect(answered.records).toHaveLength(before.records.length);
    expect(answered.records.filter(({ isInTrash }) => isInTrash)).toEqual([
      { name: 'Listrik', amount: paidOnce, isInTrash: true },
    ]);
    expect(answered.balances).toEqual(after.balances);
  },
  60_000,
);
