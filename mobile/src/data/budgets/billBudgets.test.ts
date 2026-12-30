import { payBillDue, type NewPayment } from '@/data/bills/payments';
import {
  changeBillDue,
  saveBill,
  skipBillDue,
  stopBill,
  takeBillSkipBack,
  type NewBill,
} from '@/data/bills/bills';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { saveRecord } from '@/data/records/recordRepository';
import { saveRefund } from '@/data/records/refunds';
import type { BuiltInCategoryKey } from '@/data/types';
import { createBudgetFixtures, currentStart, nextStart, pastStart } from '@/test/budgetFixtures';
import { billMoveOffer } from '@/domain/bills/billLimits';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah, sumMoney } from '@/domain/money';
import { getPeriodBudgets, listBudgetRecords, type PeriodBudget } from './periodBudgets';
import { saveStartDay } from './startDay';
import { getThresholdStates } from './thresholdStates';

const listrik: NewBill = {
  id: 'listrik',
  name: 'Listrik',
  isChanging: false,
  amount: rupiah(485_000),
  budget: { type: 'new', categoryId: 'listrik-category' },
  addsToLimit: false,
  reminder: null,
  schedule: { kind: 'monthly', day: 19 },
  payments: null,
};

const motor: NewBill = {
  ...listrik,
  id: 'motor',
  name: 'Cicilan motor',
  amount: rupiah(620_000),
  budget: { type: 'new', categoryId: 'motor-category' },
  schedule: { kind: 'monthly', day: 31 },
};

const date = parseLocalDate;
const offerFor = (budgets: readonly PeriodBudget[], categoryId: string) =>
  billMoveOffer(
    budgets.map(({ rule }) => rule),
    categoryId,
  );
const whole = ({ amount }: { amount: number }) => amount / 100;

async function setUp(today = '2026-12-01') {
  const fixtures = await createBudgetFixtures();
  const { data, category } = fixtures;
  await fixtures.addWallet('bank', 20_000_000, { type: 'bank', openingDate: date('2026-11-01') });
  data.setNow(today);

  const addBill = (values: Partial<NewBill> = {}) =>
    saveBill(data, { ...listrik, ...values }, builtInIcons);
  const inCategory = (key: BuiltInCategoryKey, addsToLimit = false) => ({
    budget: { type: 'existing', categoryId: category(key) } as const,
    addsToLimit,
  });
  let payments = 0;
  const pay = (billId: string, key: string, amount: number, values: Partial<NewPayment> = {}) =>
    payBillDue(data, {
      billId,
      key: key as NewPayment['key'],
      recordId: `payment-${++payments}`,
      walletId: 'bank',
      cardWalletId: null,
      amount: rupiah(amount),
      total: null,
      ...values,
    });
  const spend = (id: string, key: BuiltInCategoryKey, amount: number, on = '2026-12-01') =>
    saveRecord(
      data,
      fixtures.expense({
        id,
        walletId: 'bank',
        categoryId: category(key),
        amount: rupiah(amount),
        date: date(on),
      }),
    );
  const budgetOf = async (categoryId: string, start = currentStart) => {
    const found = (await getPeriodBudgets(data, start)).budgets.find(
      (budget) => budget.category.id === categoryId,
    );
    if (!found) return null;
    return {
      limit: whole(found.use.limit),
      used: whole(found.use.used),
      left: whole(found.use.left),
      excess: whole(found.use.excess),
      isOnlyBills: found.rule.isOnlyBills,
      isEstimate: found.rule.isEstimate,
      unpaid: whole(found.rule.unpaid),
    };
  };
  return { ...fixtures, addBill, inCategory, pay, spend, budgetOf };
}

async function expectRowsToBeUsed(data: Awaited<ReturnType<typeof setUp>>['data'], start: string) {
  const { budgets } = await getPeriodBudgets(data, date(start));
  for (const { category, use } of budgets) {
    const { records, refunds } = await listBudgetRecords(data, category.id, date(start));
    const rows = [...records.filter(({ isCounted }) => isCounted), ...refunds];
    const sum = sumMoney(rows.map(({ shownAmount }) => shownAmount));
    expect([category.id, -sum.amount || 0]).toEqual([category.id, use.used.amount]);
  }
}

describe('the limit of a category from bills', () => {
  it('TAG-10: a new bill without a budget gives its category a limit and the payment uses it', async () => {
    const { data, addBill, pay, budgetOf } = await setUp('2026-11-01');
    await saveStartDay(data, 25);
    data.setNow('2026-12-01');
    await addBill();
    const start = date('2026-11-25');

    expect(await budgetOf('listrik-category', start)).toMatchObject({ limit: 485_000, used: 0 });

    data.setNow('2026-12-19');
    await pay('listrik', '2026-12', 485_000);

    expect(await budgetOf('listrik-category', start)).toMatchObject({
      limit: 485_000,
      used: 485_000,
      left: 0,
    });
    await expectRowsToBeUsed(data, start);
  });

  it('TAG-14: a yearly bill gives its full amount to its period only', async () => {
    const { addBill, budgetOf } = await setUp();
    await addBill({ schedule: { kind: 'yearly', month: 12, day: 19 } });

    expect(await budgetOf('listrik-category')).toMatchObject({ limit: 485_000 });
    expect(await budgetOf('listrik-category', nextStart)).toBeNull();
  });

  it('TAG-11: sums the bills of a category without a user limit', async () => {
    const { data, addBill, inCategory, budgetOf, category } = await setUp();
    await addBill(inCategory('house'));
    await addBill({
      ...inCategory('house'),
      id: 'internet',
      name: 'Internet',
      amount: rupiah(350_000),
    });
    expect(await budgetOf(category('house'))).toMatchObject({ limit: 835_000, isOnlyBills: true });

    await changeBillDue(
      data,
      {
        ...inCategory('house'),
        billId: 'internet',
        key: '2026-12' as NewPayment['key'],
        name: 'Internet',
        date: date('2026-12-19'),
        amount: rupiah(375_000),
        reminder: null,
      },
      builtInIcons,
    );

    expect(await budgetOf(category('house'))).toMatchObject({ limit: 860_000 });
    expect(await budgetOf(category('house'), nextStart)).toMatchObject({ limit: 835_000 });
  });

  it('TAG-11: follows a skip and a stop, and keeps the sum of a past period', async () => {
    const { data, addBill, inCategory, budgetOf, category } = await setUp('2026-11-01');
    await addBill(inCategory('house'));
    data.setNow('2026-12-01');
    const ref = { billId: 'listrik', key: '2026-12' as NewPayment['key'] };

    await skipBillDue(data, ref);
    expect(await budgetOf(category('house'))).toBeNull();

    await takeBillSkipBack(data, ref);
    await stopBill(data, 'listrik');

    expect(await budgetOf(category('house'))).toMatchObject({ limit: 485_000 });
    expect(await budgetOf(category('house'), nextStart)).toBeNull();
    expect(await budgetOf(category('house'), pastStart)).toMatchObject({ limit: 485_000 });
  });

  it('TAG-11: adds a bill to a user limit only when the user asks for it', async () => {
    const added = await setUp();
    await added.limit('house', 1_000_000);
    await added.addBill(added.inCategory('house', true));
    const kept = await setUp();
    await kept.limit('house', 1_000_000);
    await kept.addBill(kept.inCategory('house'));

    expect(await added.budgetOf(added.category('house'))).toMatchObject({ limit: 1_485_000 });
    expect(await kept.budgetOf(kept.category('house'))).toMatchObject({ limit: 1_000_000 });
    expect(await added.budgetOf(added.category('house'), nextStart)).toMatchObject({
      limit: 485_000,
    });

    await added.limit('house', 1_000_000, nextStart);
    await kept.limit('house', 1_000_000, nextStart);

    expect(await added.budgetOf(added.category('house'), nextStart)).toMatchObject({
      limit: 1_485_000,
    });
    expect(await kept.budgetOf(kept.category('house'), nextStart)).toMatchObject({
      limit: 1_000_000,
    });
  });

  it('TAG-11: removes a user limit and goes back to the sum of the bills', async () => {
    const { addBill, inCategory, limit, remove, budgetOf, category } = await setUp();
    await addBill(inCategory('house'));
    await limit('house', 1_000_000);

    await remove('house');

    expect(await budgetOf(category('house'))).toMatchObject({ limit: 485_000, isOnlyBills: true });
  });

  it('shows an unpaid bill as not used, and the used amount and date after the payment', async () => {
    const { data, addBill, pay } = await setUp();
    await addBill();
    const read = async () => (await getPeriodBudgets(data, currentStart)).budgets[0];

    expect(await read()).toMatchObject({ use: { used: rupiah(0) } });
    expect((await read())!.dues).toMatchObject([
      { name: 'Listrik', date: '2026-12-19', isPaid: false, counted: [] },
    ]);

    data.setNow('2026-12-21');
    await pay('listrik', '2026-12', 485_000);

    expect(await read()).toMatchObject({ use: { used: rupiah(485_000) } });
    expect((await read())!.dues).toMatchObject([
      { isPaid: true, counted: [{ paidOn: '2026-12-21' }] },
    ]);
  });

  it('includes the bill budgets in the summary', async () => {
    const { data, addBill, limit, spend, pay } = await setUp('2026-11-30');
    data.setNow('2026-12-01');
    await addBill();
    await addBill(motor);
    await limit('food', 3_000_000);
    await limit('shopping', 2_000_000);
    await limit('transport', 1_000_000);
    await limit('entertainment', 500_000);
    await spend('food', 'food', 2_708_000);
    await spend('shopping', 'shopping', 1_600_000);
    await spend('transport', 'transport', 900_000);
    await spend('entertainment', 'entertainment', 300_000);
    data.setNow('2026-11-30');
    await pay('motor', '2026-12', 620_000);
    data.setNow('2026-12-21');

    const summary = async () => {
      const { total, fromBills } = await getPeriodBudgets(data, currentStart);
      return {
        fromBills: whole(fromBills),
        limit: whole(total.limit),
        left: whole(total.left),
        percentage: total.percentage,
      };
    };

    expect(await summary()).toEqual({
      fromBills: 1_105_000,
      limit: 7_605_000,
      left: 1_477_000,
      percentage: 81,
    });
    await pay('listrik', '2026-12', 485_000);
    expect(await summary()).toMatchObject({ left: 992_000 });
    await expectRowsToBeUsed(data, currentStart);
  });

  it('TAG-8: counts a partial payment and keeps the bill unpaid', async () => {
    const { data, addBill, pay, budgetOf } = await setUp();
    await addBill(motor);

    await pay('motor', '2026-12', 300_000);

    expect(await budgetOf('motor-category')).toMatchObject({
      limit: 620_000,
      used: 300_000,
      left: 320_000,
      unpaid: 320_000,
    });
    const [budget] = (await getPeriodBudgets(data, currentStart)).budgets;
    expect(budget!.dues).toMatchObject([{ isPaid: false, isPartlyPaid: true }]);
  });

  it('TAG-17: counts a payment in the period of its due date', async () => {
    const { data, addBill, pay, budgetOf } = await setUp('2026-11-01');
    await saveStartDay(data, 25);
    data.setNow('2026-12-01');
    await addBill();
    await addBill(motor);
    data.setNow('2026-12-21');
    await pay('motor', '2026-12', 620_000);
    data.setNow('2026-12-27');
    await pay('listrik', '2026-12', 485_000);
    const before = date('2026-11-25');
    const after = date('2026-12-25');

    expect(await budgetOf('motor-category', before)).toBeNull();
    expect(await budgetOf('motor-category', after)).toMatchObject({ used: 620_000 });
    expect(await budgetOf('listrik-category', before)).toMatchObject({ used: 485_000 });
    expect(await budgetOf('listrik-category', after)).toMatchObject({ used: 0 });
    const rows = await listBudgetRecords(data, 'motor-category', after);
    expect(rows.records).toMatchObject([{ record: { date: '2026-12-21' } }]);
    await expectRowsToBeUsed(data, before);
    await expectRowsToBeUsed(data, after);
  });

  it('TAG-17: counts a refund of a payment on its own date', async () => {
    const { data, addBill, pay, budgetOf } = await setUp('2026-11-01');
    await addBill();
    data.setNow('2027-01-05');
    await pay('listrik', '2026-12', 485_000);
    await saveRefund(data, {
      id: 'back',
      expenseId: 'payment-1',
      categoryId: null,
      amount: rupiah(85_000),
      date: date('2027-01-05'),
    });

    expect(await budgetOf('listrik-category')).toMatchObject({ used: 485_000 });
    expect(await budgetOf('listrik-category', nextStart)).toMatchObject({ used: -85_000 });
    await expectRowsToBeUsed(data, currentStart);
    await expectRowsToBeUsed(data, nextStart);
  });

  it('TAG-18: uses the last amount as an estimate and then the paid amount', async () => {
    const { addBill, pay, budgetOf } = await setUp();
    await addBill({ isChanging: true });
    expect(await budgetOf('listrik-category')).toMatchObject({ limit: 485_000, isEstimate: true });

    await pay('listrik', '2026-12', 512_000);

    expect(await budgetOf('listrik-category')).toMatchObject({
      limit: 512_000,
      left: 0,
      isEstimate: false,
    });
  });

  it('TAG-18: gives no limit without an estimate until the first amount', async () => {
    const { addBill, pay, budgetOf } = await setUp();
    await addBill({ isChanging: true, amount: null });
    expect(await budgetOf('listrik-category')).toBeNull();

    await pay('listrik', '2026-12', 600_000);

    expect(await budgetOf('listrik-category')).toMatchObject({ limit: 600_000 });
  });

  it('TAG-12: never moves the money of an unpaid bill', async () => {
    const { data, addBill, inCategory, limit, spend, move, category, budgetOf } = await setUp();
    await addBill(inCategory('house', true));
    await limit('house', 1_000_000);
    await limit('food', 100_000);
    await spend('food', 'food', 1_100_000);
    const offerOf = async () =>
      offerFor((await getPeriodBudgets(data, currentStart)).budgets, category('food'));

    expect((await offerOf())?.sources).toMatchObject([{ categoryId: category('house') }]);
    await spend('more', 'food', 1);
    expect(await offerOf()).toBeNull();
    expect(await move('house', 'food', 1_000_001)).toBe(false);
    await data.database.run("DELETE FROM records WHERE id = 'more'");

    expect(await move('house', 'food', 1_000_000)).toBe(true);
    expect(await budgetOf(category('house'))).toMatchObject({ limit: 485_000 });
    expect(await budgetOf(category('food'))).toMatchObject({ limit: 1_100_000 });
  });

  it('TAG-11: offers no move to or from a category without a user limit', async () => {
    const { data, addBill, limit, spend, move, category } = await setUp();
    await addBill({ budget: { type: 'existing', categoryId: category('house') } });
    await limit('food', 2_000_000);
    await spend('house', 'house', 525_000);

    const { budgets } = await getPeriodBudgets(data, currentStart);

    expect(offerFor(budgets, category('house'))).toBeNull();
    expect(await move('food', 'house', 40_000)).toBe(false);
  });

  it('keeps each bill in one period after a new start day', async () => {
    const { data, addBill, inCategory, budgetOf, category } = await setUp();
    await addBill(inCategory('house'));
    await addBill({ ...motor, ...inCategory('house') });
    data.setNow('2026-12-21');

    await saveStartDay(data, 25);

    expect(await budgetOf(category('house'))).toMatchObject({ limit: 485_000 });
    expect(await budgetOf(category('house'), date('2026-12-25'))).toMatchObject({
      limit: 1_105_000,
    });
  });
});

describe('the warnings of a category from bills', () => {
  const sent = (data: Awaited<ReturnType<typeof setUp>>['data']) =>
    data.database.all<{ threshold: number; status: string }>(
      'SELECT threshold, status FROM budget_warnings ORDER BY threshold',
    );

  it('gives no warning while the limit and the use come only from bills', async () => {
    const { data, addBill, pay } = await setUp();
    await addBill();

    const { warnings } = await pay('listrik', '2026-12', 485_000);

    expect(warnings).toEqual([]);
    expect(await sent(data)).toEqual([]);
    expect(await getThresholdStates(data, 'listrik-category')).toBeNull();
  });

  it('warns after one expense that is not a bill', async () => {
    const { data, addBill, inCategory, pay, category } = await setUp();
    await addBill(inCategory('house'));
    await pay('listrik', '2026-12', 485_000);

    const { warnings } = await saveRecord(data, {
      id: 'lamp',
      type: 'expense',
      name: 'Lampu',
      amount: rupiah(10_000),
      date: date('2026-12-01'),
      walletId: 'bank',
      categoryId: category('house'),
    });

    expect(warnings).toMatchObject([{ threshold: 100 }]);
    expect(await getThresholdStates(data, category('house'))).toMatchObject({
      reached: { status: 'given' },
    });
  });
});
