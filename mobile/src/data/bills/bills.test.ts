import { saveStartDay } from '@/data/budgets/startDay';
import { listCategories } from '@/data/categories/categoryRepository';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { lateDues, upcomingDues } from '@/domain/bills/billList';
import { dueStates } from '@/domain/bills/dueStates';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { createTestData, type TestData } from '@/test/createTestData';
import { createFailingDriver } from '@/test/failingDriver';
import {
  changeBill,
  changeBillDue,
  listBills,
  saveBill,
  skipBillDue,
  stopBill,
  takeBillSkipBack,
  type BillChange,
  type NewBill,
} from './bills';

const names = builtInIcons;
const today = parseLocalDate('2026-12-21');

const electricity: NewBill = {
  id: 'electricity',
  name: 'Listrik',
  isChanging: false,
  amount: rupiah(485_000),
  budget: { type: 'new', categoryId: 'electricity-category' },
  addsToLimit: false,
  reminder: 1,
  schedule: { kind: 'once', date: parseLocalDate('2026-12-19') },
  payments: null,
};

const monthly: NewBill = {
  ...electricity,
  id: 'internet',
  name: 'Internet',
  amount: rupiah(350_000),
  budget: { type: 'new', categoryId: 'internet-category' },
  schedule: { kind: 'monthly', day: 25 },
};

const changeOf = (bill: NewBill, values: Partial<BillChange> = {}): BillChange => ({
  ...bill,
  billId: bill.id,
  key: '2026-12',
  ...values,
});

const save = (data: TestData, bill: NewBill) => saveBill(data, bill, names);

async function createFixtures(data?: TestData) {
  const context = data ?? (await createTestData());
  const records = await createRecordFixtures(context);
  return { ...records, data: context };
}

const count = async ({ database }: TestData, table: string) =>
  (await database.all<{ total: number }>(`SELECT count(*) AS total FROM ${table}`))[0]!.total;

async function billOf(data: TestData, id: string) {
  const { bills, history } = await listBills(data);
  return { bill: bills.find((bill) => bill.id === id)!, history };
}

async function duesOf(data: TestData, id: string, until = '2027-03-31') {
  const { bill } = await billOf(data, id);
  return dueStates(bill, parseLocalDate(until)).map((due) => [
    due.date,
    due.amount === null ? null : due.amount.amount / 100,
    due.isSkipped,
  ]);
}

const historyOf = ({ database }: TestData, entity: string) =>
  database.all<{ entity_id: string }>('SELECT entity_id FROM change_log WHERE entity = ?', [
    entity,
  ]);

it('TAG-10: adds a monthly bill with its own category, and changes no balance', async () => {
  const fixtures = await createFixtures();
  const { data, addWallet, balanceOf } = fixtures;
  await addWallet('cash', 6_050_000);

  await save(data, monthly);

  const { bill, history } = await billOf(data, 'internet');
  expect(upcomingDues(bill, today, history)).toMatchObject([
    { date: '2026-12-25', name: 'Internet', amount: rupiah(350_000) },
  ]);
  expect(bill.values.made_category).toBe(true);
  expect((await listCategories(data)).expense.at(-1)).toMatchObject({
    id: 'internet-category',
    name: 'Internet',
  });
  expect(await balanceOf('cash')).toEqual(rupiah(6_050_000));
  expect(await count(data, 'records')).toBe(0);
  expect(await historyOf(data, 'bill')).toEqual([{ entity_id: 'internet' }]);
});

it('TAG-4: makes one bill and one category from two fast taps', async () => {
  const { data } = await createFixtures();
  const categories = await count(data, 'categories');

  await Promise.all([save(data, monthly), save(data, monthly)]);

  expect(await count(data, 'bills')).toBe(1);
  expect(await count(data, 'categories')).toBe(categories + 1);
});

it.each([
  [{ name: ' ' }, { name: 'empty' }],
  [{ amount: null }, { amount: 'not_positive' }],
  [{ amount: rupiah(0) }, { amount: 'not_positive' }],
])('TAG-10: saves nothing with %o', async (values, problems) => {
  const { data } = await createFixtures();

  await expect(async () => save(data, { ...monthly, ...values })).rejects.toMatchObject({
    problems,
  });

  expect(await count(data, 'bills')).toBe(0);
});

it('TAG-10: makes no second category with the name of an archived or active one', async () => {
  const { data } = await createFixtures();
  await save(data, monthly);
  const categories = await count(data, 'categories');

  await expect(
    save(data, { ...monthly, id: 'other', budget: { type: 'new', categoryId: 'second' } }),
  ).rejects.toThrow(InputError);

  expect(await count(data, 'bills')).toBe(1);
  expect(await count(data, 'categories')).toBe(categories);
});

it('TAG-18: keeps the estimate of a changing bill, and none for a credit card bill', async () => {
  const { data } = await createFixtures();
  const changing = { ...monthly, isChanging: true };

  await save(data, { ...changing, amount: rupiah(620_000) });
  await save(data, {
    ...changing,
    id: 'open',
    amount: null,
    budget: { type: 'new', categoryId: 'open-category' },
    name: 'Air',
  });
  await save(data, { ...changing, id: 'card', budget: { type: 'none' } });

  expect((await billOf(data, 'internet')).bill.values.terms[0]).toMatchObject({
    amount: 62_000_000,
  });
  expect((await billOf(data, 'open')).bill.values.terms[0]).toMatchObject({ amount: null });
  expect((await billOf(data, 'card')).bill.values).toMatchObject({
    made_category: false,
    terms: [{ amount: null, category_id: null }],
  });
});

it('TAG-6: changes only the opened period', async () => {
  const { data } = await createFixtures();
  await save(data, monthly);
  const change = {
    ...changeOf(monthly),
    amount: rupiah(375_000),
    budget: { type: 'existing', categoryId: 'internet-category' },
    date: parseLocalDate('2026-12-28'),
  } as const;

  await Promise.all([changeBillDue(data, change, names), changeBillDue(data, change, names)]);

  expect(await duesOf(data, 'internet', '2027-01-31')).toEqual([
    ['2026-12-28', 375_000, false],
    ['2027-01-25', 350_000, false],
  ]);
  expect(await historyOf(data, 'due')).toHaveLength(1);
});

it('TAG-6: refuses a day of another month for one period', async () => {
  const { data } = await createFixtures();
  await save(data, monthly);

  await expect(
    changeBillDue(data, { ...changeOf(monthly), date: parseLocalDate('2027-01-02') }, names),
  ).rejects.toMatchObject({ code: 'date_invalid' });
});

it('TAG-6: changes this period and the later ones one time', async () => {
  const { data } = await createFixtures();
  await save(data, monthly);
  const change = changeOf(monthly, {
    amount: rupiah(375_000),
    budget: { type: 'existing', categoryId: 'internet-category' },
    schedule: { kind: 'monthly', day: 28 },
  });

  await changeBill(data, change, names);
  await changeBill(data, change, names);

  expect(await duesOf(data, 'internet', '2027-01-31')).toEqual([
    ['2026-12-28', 375_000, false],
    ['2027-01-28', 375_000, false],
  ]);
  expect((await billOf(data, 'internet')).bill.values.made_category).toBe(true);
  expect(await historyOf(data, 'bill')).toHaveLength(2);
});

it('TAG-14: changes the date of a one-time bill, and keeps its key', async () => {
  const { data } = await createFixtures();
  await save(data, electricity);

  await changeBill(
    data,
    changeOf(electricity, {
      budget: { type: 'existing', categoryId: 'electricity-category' },
      schedule: { kind: 'once', date: parseLocalDate('2027-01-03') },
    }),
    names,
  );

  expect(await duesOf(data, 'electricity')).toEqual([['2027-01-03', 485_000, false]]);
  expect((await billOf(data, 'electricity')).bill.values.terms).toMatchObject([
    { from: '2026-12' },
  ]);
});

it('TAG-4: skips one due date, and takes the skip back one time', async () => {
  const { data, addWallet, balanceOf } = await createFixtures();
  await addWallet('cash', 1_000_000);
  await save(data, { ...monthly, schedule: { kind: 'monthly', day: 25 } });
  const ref = { billId: 'internet', key: '2026-12' } as const;

  await skipBillDue(data, ref);
  await skipBillDue(data, ref);

  expect(await duesOf(data, 'internet', '2027-01-31')).toEqual([
    ['2026-12-25', 350_000, true],
    ['2027-01-25', 350_000, false],
  ]);
  expect(await historyOf(data, 'due')).toHaveLength(1);

  await Promise.all([takeBillSkipBack(data, ref), takeBillSkipBack(data, ref)]);

  expect(await duesOf(data, 'internet', '2026-12-31')).toEqual([['2026-12-25', 350_000, false]]);
  expect(await historyOf(data, 'due')).toHaveLength(2);
  expect(await count(data, 'records')).toBe(0);
  expect(await balanceOf('cash')).toEqual(rupiah(1_000_000));
});

it('TAG-7: skips no installment', async () => {
  const { data } = await createFixtures();
  await save(data, { ...monthly, payments: 12 });

  await expect(skipBillDue(data, { billId: 'internet', key: '2026-12' })).rejects.toMatchObject({
    code: 'due_fixed',
  });
});

it('TAG-16: stops a bill from the next budget period, and keeps the late date', async () => {
  const { data } = await createFixtures(await createTestData('2026-12-01T09:00:00+07:00'));
  await save(data, { ...electricity, schedule: { kind: 'monthly', day: 19 } });
  data.setNow('2026-12-21T09:00:00+07:00');
  await saveStartDay(data, 25);
  const categories = await count(data, 'categories');

  await stopBill(data, 'electricity');
  await stopBill(data, 'electricity');

  const { bill } = await billOf(data, 'electricity');
  expect(bill.values.stopped_from).toBe('2026-12-25');
  expect(await duesOf(data, 'electricity')).toEqual([['2026-12-19', 485_000, false]]);
  expect(await historyOf(data, 'bill')).toHaveLength(2);
  expect(await count(data, 'categories')).toBe(categories);
});

it('TAG-16: offers no take back for a date that the stop removes', async () => {
  const { data } = await createFixtures();
  await save(data, monthly);
  const ref = { billId: 'internet', key: '2027-01' } as const;
  await skipBillDue(data, ref);
  await stopBill(data, 'internet');

  await expect(takeBillSkipBack(data, ref)).rejects.toMatchObject({ code: 'due_fixed' });

  const { bill } = await billOf(data, 'internet');
  const states = dueStates(bill, parseLocalDate('2027-01-31'));
  expect(states).toMatchObject([
    { date: '2026-12-25', isSkipped: false },
    { date: '2027-01-25', isSkipped: true, canTakeSkipBack: false },
  ]);
  expect(lateDues(states, parseLocalDate('2027-02-01'))).toHaveLength(1);
});

const writes: readonly (readonly [string, (data: TestData) => Promise<unknown>])[] = [
  ['a new bill', (data) => save(data, electricity)],
  [
    'a change of this period and later',
    (data) =>
      changeBill(
        data,
        changeOf(monthly, {
          budget: { type: 'new', categoryId: 'second' },
          name: 'Internet rumah',
        }),
        names,
      ),
  ],
  [
    'a change of one period',
    (data) =>
      changeBillDue(
        data,
        {
          ...changeOf(monthly),
          budget: { type: 'new', categoryId: 'second' },
          name: 'Internet rumah',
          date: parseLocalDate('2026-12-28'),
        },
        names,
      ),
  ],
  ['a skip', (data) => skipBillDue(data, { billId: 'internet', key: '2026-12' })],
  ['a stop', (data) => stopBill(data, 'internet')],
];

it.each(writes)('TAG-4: a failed write of %s leaves no part', async (_, write) => {
  const tables = ['bills', 'bill_dues', 'categories', 'change_log'];
  const readAll = (data: TestData) =>
    Promise.all(tables.map((table) => data.database.all(`SELECT * FROM ${table}`)));
  let calls = 0;
  for (let isDone = false; !isDone; calls += 1) {
    const { driver, failAfter } = createFailingDriver();
    const { data } = await createFixtures(await createTestData(undefined, driver));
    await save(data, monthly);
    const before = await readAll(data);

    failAfter(calls);
    isDone = await write(data).then(
      () => true,
      () => false,
    );
    failAfter(Infinity);

    if (!isDone) expect(await readAll(data)).toEqual(before);
  }
  expect(calls).toBeGreaterThan(3);
});
