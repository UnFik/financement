import { changeBillDue, saveBill } from '@/data/bills/bills';
import { payBillDue } from '@/data/bills/payments';
import { deleteLimit, saveLimit } from '@/data/budgets/limits';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { saveRecord } from '@/data/records/recordRepository';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { billInput, type BillDraft } from '@/features/bills/form/billDraft';
import { createBudgetFixtures, currentStart } from '@/test/budgetFixtures';

const date = parseLocalDate;
const categoryId = 'listrik-category';

const draft: BillDraft = {
  name: 'Listrik',
  isChanging: true,
  amount: rupiah(485_000),
  budget: { type: 'new' },
  addsToLimit: null,
  reminder: undefined,
  schedule: { kind: 'monthly', day: 19 },
  payments: null,
};

async function setUp(values: Partial<BillDraft> = {}) {
  const fixtures = await createBudgetFixtures();
  const { data } = fixtures;
  await fixtures.addWallet('bank', 20_000_000, { type: 'bank', openingDate: date('2026-11-01') });
  data.setNow('2026-12-01');
  const save = (id: string, changes: Partial<BillDraft> = {}) =>
    saveBill(
      data,
      { id, ...billInput({ ...draft, ...values, ...changes }, categoryId, null) },
      builtInIcons,
    );
  await save('listrik');

  const budget = async (id = categoryId) => {
    const found = (await fixtures.read()).budgets.find(({ category }) => category.id === id)!;
    return {
      limit: found.use.limit.amount / 100,
      excess: found.use.excess.amount / 100,
    };
  };
  const add = (whole: number) =>
    saveLimit(data, { categoryId, periodStart: currentStart, amount: rupiah(whole) });
  const spend = (whole: number) =>
    saveRecord(
      data,
      fixtures.expense({
        id: 'spend',
        walletId: 'bank',
        categoryId,
        amount: rupiah(whole),
        date: date('2026-12-01'),
      }),
    );
  return { ...fixtures, budget, add, spend };
}

test('an amount that the user adds goes on top of a limit from bills', async () => {
  const { budget, add, spend } = await setUp();
  await spend(525_000);
  expect(await budget()).toEqual({ limit: 485_000, excess: 40_000 });

  await add(40_000);

  expect(await budget()).toEqual({ limit: 525_000, excess: 0 });
});

test('the addition stays when the bill changes', async () => {
  const { data, budget, add } = await setUp();
  await add(40_000);

  await payBillDue(data, {
    billId: 'listrik',
    key: '2026-12' as MonthKey,
    recordId: 'payment',
    walletId: 'bank',
    cardWalletId: null,
    amount: rupiah(512_000),
    total: null,
  });

  expect(await budget()).toMatchObject({ limit: 552_000 });
});

test('the limit from the bill stays when the user removes the addition', async () => {
  const { data, budget, add } = await setUp();
  await add(40_000);

  await deleteLimit(data, { categoryId, periodStart: currentStart });

  expect(await budget()).toMatchObject({ limit: 485_000 });
});

test.each([
  [null, 1_485_000],
  [true, 1_485_000],
  [false, 1_000_000],
])('the answer %s about the limit of a category gives %d', async (addsToLimit, expected) => {
  const { budget, limit, category, data } = await setUp({ budget: { type: 'new' } });
  await limit('food', 1_000_000);

  await saveBill(
    data,
    {
      id: 'makan',
      ...billInput(
        { ...draft, budget: { type: 'existing', categoryId: category('food') }, addsToLimit },
        categoryId,
        null,
      ),
    },
    builtInIcons,
  );

  expect(await budget(category('food'))).toMatchObject({ limit: expected });
});

test('a change of one period does not remove the addition of a new budget', async () => {
  const { data, budget, add } = await setUp();
  await add(40_000);

  const change = {
    billId: 'listrik',
    key: '2026-12' as MonthKey,
    name: 'Listrik rumah',
    date: date('2026-12-19'),
    amount: rupiah(485_000),
    budget: { type: 'new', categoryId: 'second-category' },
    addsToLimit: false,
    reminder: null,
  } as const;
  await changeBillDue(data, change, builtInIcons);

  await saveLimit(data, {
    categoryId: 'second-category',
    periodStart: currentStart,
    amount: rupiah(40_000),
  });

  expect(await budget('second-category')).toMatchObject({ limit: 525_000 });
});
