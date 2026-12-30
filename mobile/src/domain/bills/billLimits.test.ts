import { budgetUse } from '@/domain/budgets/budgetUse';
import { noWarnings, warningAfter } from '@/domain/budgets/budgetWarning';
import { rupiah, zeroMoney } from '@/domain/money';
import { periodAt, type Period, type StartDayHistory } from '@/domain/period';
import type { LocalDate } from '@/domain/localDate';
import type { BillData, BillPayment } from './billDues';
import type { BillTerm, DueValues, MonthKey } from './billValues';
import { lateDues } from './billList';
import { dueStates } from './dueStates';
import {
  amountToGive,
  billBudgets,
  billBudgetTotals,
  billMoveOffer,
  billShares,
  budgetsThatNeedAction,
  categoriesWithOtherExpense,
  offersLimit,
  usedInPeriod,
  warningLevel,
  type BillBudget,
  type DatedExpense,
  type UserLimit,
} from './billLimits';

const NOVEMBER: Period = { start: '2026-11-25', end: '2026-12-24' };
const DECEMBER: Period = { start: '2026-12-25', end: '2027-01-24' };

interface Bill {
  readonly id: string;
  readonly day: number;
  readonly amount: number | null;
  readonly category?: string;
  readonly from?: MonthKey;
  readonly term?: Partial<BillTerm>;
}

const billOf = (
  { id, day, amount, category = id, from = '2026-12', term = {} }: Bill,
  rest: Partial<BillData> = {},
): BillData => ({
  id,
  values: {
    terms: [
      {
        from,
        first: from,
        day,
        kind: 'monthly',
        name: id,
        is_changing: false,
        amount: amount === null ? null : rupiah(amount).amount,
        category_id: category,
        adds_to_limit: true,
        reminder: 3,
        ...term,
      },
    ],
    payments: null,
    made_category: true,
    stopped_from: null,
    created_at: 0,
    updated_at: 0,
  },
  changes: [],
  payments: [],
  ...rest,
});

const payment = (bill: string, key: MonthKey, amount: number): BillPayment => ({
  id: `${bill}-${key}`,
  values: {
    bill_id: bill,
    due_key: key,
    record_id: `record-${bill}-${key}`,
    total: null,
    known: [],
    created_at: 1,
  },
  amount: rupiah(amount).amount,
  paidOn: '2026-12-21',
  isInTrash: false,
  firstPlace: null,
});

const own = (bill: string, fields: Partial<DueValues>): DueValues => ({
  bill_id: bill,
  due_key: '2026-12',
  is_skipped: false,
  created_at: 0,
  updated_at: 0,
  ...fields,
});

const limit = (categoryId: string, typed: number, moved = 0): UserLimit => ({
  categoryId,
  typed: rupiah(typed),
  moved: rupiah(moved),
});

const expense = (
  categoryId: string,
  amount: number,
  date: LocalDate = '2026-12-01',
  dueDate: LocalDate | null = null,
): DatedExpense => ({ categoryId, amount: rupiah(amount), date, dueDate });

interface Read {
  readonly bills?: readonly BillData[];
  readonly limits?: readonly UserLimit[];
  readonly expenses?: readonly DatedExpense[];
  readonly period?: Period;
}

const read = ({ bills = [], limits = [], expenses = [], period = NOVEMBER }: Read) =>
  billBudgets(
    limits,
    billShares(
      bills.flatMap((bill) => dueStates(bill, period.end)),
      period,
    ),
    usedInPeriod(expenses, [], period),
    categoriesWithOtherExpense(expenses, period),
  );

const of = (budgets: readonly BillBudget[], categoryId: string) =>
  budgets.find((budget) => budget.categoryId === categoryId);

const listrik = billOf({ id: 'listrik', day: 19, amount: 485_000 });
const listrikInRumah = billOf({ id: 'listrik', day: 19, amount: 485_000, category: 'rumah' });
const internet = billOf({ id: 'internet', day: 25, amount: 350_000, from: '2026-11' });
const motor = billOf({ id: 'motor', day: 30, amount: 620_000, from: '2026-11' });

describe('limit from bills', () => {
  it('TAG-10: a new bill gives its amount to the period of its due date', () => {
    expect(of(read({ bills: [listrik] }), 'listrik')?.limit).toEqual(rupiah(485_000));
    expect(billBudgetTotals(read({ bills: [listrik] })).total.limit).toEqual(rupiah(485_000));
  });

  it('TAG-14: a yearly bill adds its full amount to one period', () => {
    const tax = billOf({
      id: 'pajak',
      day: 15,
      amount: 1_200_000,
      from: '2027-01',
      term: { kind: 'yearly' },
    });

    expect(of(read({ bills: [tax], period: DECEMBER }), 'pajak')?.limit).toEqual(rupiah(1_200_000));
    expect(read({ bills: [tax], period: { start: '2027-01-25', end: '2027-02-24' } })).toEqual([]);
  });

  it('TAG-11: two bills make one sum, and a change of one date changes one period', () => {
    const bills = [
      listrikInRumah,
      billOf({ id: 'internet', day: 19, amount: 350_000, category: 'rumah' }),
    ];
    const changed = [
      bills[0]!,
      { ...bills[1]!, changes: [own('internet', { amount: rupiah(375_000).amount })] },
    ];

    expect(of(read({ bills }), 'rumah')?.limit).toEqual(rupiah(835_000));
    expect(of(read({ bills: changed }), 'rumah')?.limit).toEqual(rupiah(860_000));
    expect(of(read({ bills: changed, period: DECEMBER }), 'rumah')?.limit).toEqual(rupiah(835_000));
  });

  it('TAG-11: adds the bill to the limit of the user or keeps the limit', () => {
    const kept = billOf({
      id: 'listrik',
      day: 19,
      amount: 485_000,
      category: 'rumah',
      term: { adds_to_limit: false },
    });
    const limits = [limit('rumah', 1_000_000)];

    expect(of(read({ bills: [listrikInRumah], limits }), 'rumah')?.limit).toEqual(
      rupiah(1_485_000),
    );
    expect(of(read({ bills: [kept], limits }), 'rumah')?.limit).toEqual(rupiah(1_000_000));
    expect(of(read({ bills: [kept] }), 'rumah')?.limit).toEqual(rupiah(485_000));
  });

  it('TAG-4: a skipped date adds no limit', () => {
    const skipped = { ...listrik, changes: [own('listrik', { is_skipped: true })] };

    expect(read({ bills: [skipped] })).toEqual([]);
  });

  it('TAG-19: a credit card bill has no budget', () => {
    const card = billOf({ id: 'kartu', day: 19, amount: 1, term: { category_id: null } });

    expect(read({ bills: [card] })).toEqual([]);
  });
});

describe('used and unpaid', () => {
  const limits = [
    limit('makan', 2_500_000),
    limit('belanja', 1_800_000),
    limit('transportasi', 1_200_000),
    limit('hiburan', 1_000_000),
  ];
  const paidMotor = { ...motor, payments: [payment('motor', '2026-11', 620_000)] };
  const expenses = [
    expense('makan', 5_508_000),
    expense('motor', 620_000, '2026-11-30', '2026-11-30'),
  ];

  it('TAG-12: an unpaid bill is not used money', () => {
    const budgets = read({ bills: [listrik, paidMotor], limits, expenses });
    const { total, fromBills } = billBudgetTotals(budgets);

    expect(of(budgets, 'listrik')).toMatchObject({ used: zeroMoney, unpaid: rupiah(485_000) });
    expect(of(budgets, 'motor')).toMatchObject({ used: rupiah(620_000), unpaid: zeroMoney });
    expect(fromBills).toEqual(rupiah(1_105_000));
    expect(total).toMatchObject({
      limit: rupiah(7_605_000),
      percentage: 81,
      left: rupiah(1_477_000),
    });
  });

  it('TAG-12: the payment is used money', () => {
    const paid = { ...listrik, payments: [payment('listrik', '2026-12', 485_000)] };
    const budgets = read({
      bills: [paid, paidMotor],
      limits,
      expenses: [...expenses, expense('listrik', 485_000, '2026-12-21', '2026-12-19')],
    });

    expect(of(budgets, 'listrik')).toMatchObject({ used: rupiah(485_000), unpaid: zeroMoney });
    expect(billBudgetTotals(budgets).total.left).toEqual(rupiah(992_000));
  });

  it('TAG-8: a part is used and the rest stays unpaid', () => {
    const part = { ...motor, payments: [payment('motor', '2026-11', 300_000)] };
    const [budget] = read({
      bills: [part],
      expenses: [expense('motor', 300_000, '2026-12-21', '2026-11-30')],
    });

    expect(budget).toMatchObject({
      limit: rupiah(620_000),
      used: rupiah(300_000),
      unpaid: rupiah(320_000),
    });
  });

  it('TAG-17: a payment counts in the period of the due date', () => {
    const early = [expense('motor', 620_000, '2026-12-21', '2026-12-31')];
    const late = [expense('listrik', 485_000, '2026-12-27', '2026-12-19')];

    expect(usedInPeriod(early, [], NOVEMBER).size).toBe(0);
    expect(usedInPeriod(early, [], DECEMBER).get('motor')).toEqual(rupiah(620_000));
    expect(usedInPeriod(late, [], NOVEMBER).get('listrik')).toEqual(rupiah(485_000));
    expect(usedInPeriod(late, [], DECEMBER).size).toBe(0);
  });

  it('a refund counts on its own date', () => {
    const refund = { categoryId: 'rumah', amount: rupiah(50_000), date: '2026-12-26' as const };
    const spent = [expense('rumah', 230_000, '2026-12-26')];

    expect(usedInPeriod(spent, [refund], DECEMBER).get('rumah')).toEqual(rupiah(180_000));
    expect(usedInPeriod(spent, [refund], NOVEMBER).size).toBe(0);
  });

  it('TAG-17: a bill and a purchase use one category', () => {
    const limits = [limit('rumah', 1_000_000)];
    const purchase = expense('rumah', 200_000);
    const paid = { ...listrikInRumah, payments: [payment('listrik', '2026-12', 485_000)] };
    const before = read({ bills: [listrikInRumah], limits, expenses: [purchase] });
    const after = read({
      bills: [paid],
      limits,
      expenses: [purchase, expense('rumah', 485_000, '2026-12-21', '2026-12-19')],
    });

    expect(before[0]).toMatchObject({ used: rupiah(200_000), limit: rupiah(1_485_000) });
    expect(after[0]).toMatchObject({ used: rupiah(685_000), limit: rupiah(1_485_000) });
  });

  it('TAG-11: the next period adds its bills to the copied limit of the user', () => {
    const rumah = billOf({ id: 'listrik', day: 19, amount: 485_000, category: 'rumah' });
    const budgets = read({
      bills: [rumah, internet],
      limits: [limit('rumah', 1_000_000)],
      period: DECEMBER,
    });

    expect(budgets.map(({ categoryId, typed, limit: sum }) => [categoryId, typed, sum])).toEqual([
      ['rumah', rupiah(1_000_000), rupiah(1_485_000)],
      ['internet', null, rupiah(350_000)],
    ]);
  });
});

describe('estimated limit', () => {
  const changing = (amount: number | null, rest: Partial<BillData> = {}) =>
    billOf({ id: 'listrik', day: 19, amount, term: { is_changing: true } }, rest);

  it('TAG-18: uses the last amount with the mark, and then the real amount', () => {
    const november = billOf(
      { id: 'listrik', day: 19, amount: null, from: '2026-11', term: { is_changing: true } },
      { payments: [payment('listrik', '2026-11', 485_000)] },
    );
    const december = {
      ...november,
      payments: [...november.payments, payment('listrik', '2026-12', 512_000)],
    };

    expect(read({ bills: [november] })[0]).toMatchObject({
      limit: rupiah(485_000),
      isEstimate: true,
    });
    expect(read({ bills: [december] })[0]).toMatchObject({
      limit: rupiah(512_000),
      isEstimate: false,
    });
  });

  it('TAG-18: has no limit without an estimate until the first amount', () => {
    const paid = changing(null, { payments: [payment('listrik', '2026-12', 600_000)] });

    expect(read({ bills: [changing(null)] })).toEqual([]);
    expect(read({ bills: [paid] })[0]?.limit).toEqual(rupiah(600_000));
  });
});

describe('move of a limit', () => {
  const overLimit = [expense('makan', 2_680_000)];
  const limits = [limit('makan', 2_500_000)];

  it('ANG-10: an unpaid bill is not a source', () => {
    const budgets = read({ bills: [listrik], limits, expenses: overLimit });

    expect(billMoveOffer(budgets, 'makan')).toBeNull();
    expect(amountToGive(of(budgets, 'listrik')!)).toEqual(zeroMoney);
  });

  it('ANG-10: gives the amount that is left without the unpaid bills', () => {
    const budgets = read({
      bills: [listrikInRumah],
      limits: [...limits, limit('rumah', 1_000_000)],
      expenses: overLimit,
    });

    expect(of(budgets, 'rumah')?.limit).toEqual(rupiah(1_485_000));
    expect(amountToGive(of(budgets, 'rumah')!)).toEqual(rupiah(1_000_000));
    expect(billMoveOffer(budgets, 'makan')).toMatchObject({
      amount: rupiah(180_000),
      firstSource: { categoryId: 'rumah' },
    });
  });

  it('ANG-10: does not give more than the limit of the user', () => {
    const paid = { ...listrikInRumah, payments: [payment('listrik', '2026-12', 485_000)] };
    const budgets = read({ bills: [paid], limits: [limit('rumah', 100_000)] });

    expect(amountToGive(budgets[0]!)).toEqual(rupiah(100_000));
  });

  it('L-18: a category with only bills offers a limit and no move', () => {
    const paid = { ...listrik, payments: [payment('listrik', '2026-12', 485_000)] };
    const budgets = read({
      bills: [paid],
      limits: [limit('hiburan', 1_000_000)],
      expenses: [
        expense('listrik', 485_000, '2026-12-21', '2026-12-19'),
        expense('listrik', 40_000),
      ],
    });

    expect(offersLimit(of(budgets, 'listrik')!)).toBe(true);
    expect(offersLimit(of(budgets, 'hiburan')!)).toBe(false);
    expect(billMoveOffer(budgets, 'listrik')).toBeNull();
  });
});

describe('new start day', () => {
  const history: StartDayHistory = [
    { startDay: 25, from: '2026-12-25', transitionStart: '2026-12-01' },
  ];
  const bills = [listrik, billOf({ id: 'motor', day: 31, amount: 620_000, category: 'motor' })];
  const sum = (date: LocalDate) =>
    billBudgetTotals(read({ bills, period: periodAt(date, history) })).fromBills;

  it('R-2.3: from day 1 to day 25 keeps each date in one period', () => {
    expect(sum('2026-12-21')).toEqual(rupiah(485_000));
    expect(sum('2026-12-25')).toEqual(rupiah(1_105_000));
  });
});

describe('limit of a changing bill before its first amount', () => {
  it('TAG-18: uses the typed estimate of a new bill', () => {
    const bill = billOf({
      id: 'motor',
      day: 31,
      amount: 620_000,
      term: { is_changing: true },
    });

    expect(read({ bills: [bill], period: DECEMBER })[0]).toMatchObject({
      limit: rupiah(620_000),
      isEstimate: true,
    });
  });
});

describe('period of a payment', () => {
  it('TAG-17: the payment of 25 December counts in the period from 25 December', () => {
    const history: StartDayHistory = [
      { startDay: 25, from: '2026-01-25', transitionStart: '2026-01-01' },
    ];
    const spent = [expense('internet', 350_000, '2026-12-21', '2026-12-25')];

    expect(periodAt('2026-12-25', history)).toEqual(DECEMBER);
    expect(usedInPeriod(spent, [], DECEMBER).get('internet')).toEqual(rupiah(350_000));
    expect(usedInPeriod(spent, [], NOVEMBER).size).toBe(0);
  });

  it('TAG-18: the real amount of a changing bill is all used', () => {
    const bill = billOf(
      { id: 'listrik', day: 19, amount: 485_000, term: { is_changing: true } },
      { payments: [payment('listrik', '2026-12', 512_000)] },
    );
    const [budget] = read({
      bills: [bill],
      expenses: [expense('listrik', 512_000, '2026-12-21', '2026-12-19')],
    });

    expect(budget).toMatchObject({ limit: rupiah(512_000), isEstimate: false });
    expect(budgetUse(budget!)).toMatchObject({ used: rupiah(512_000), left: zeroMoney });
  });
});

describe('warnings of a budget with bills', () => {
  const paid = { ...listrik, payments: [payment('listrik', '2026-12', 485_000)] };
  const billExpense = expense('listrik', 485_000, '2026-12-21', '2026-12-19');
  const warningOf = (read: BillBudget) =>
    warningAfter(noWarnings, warningLevel(read), 'record').warning;

  it('ANG-2: gives no warning when a bill uses all of its own budget', () => {
    const [budget] = read({ bills: [paid], expenses: [billExpense] });

    expect(budgetUse(budget!)).toMatchObject({ percentage: 100, left: zeroMoney });
    expect(warningOf(budget!)).toBeNull();
    expect(warningAfter(noWarnings, warningLevel(budget!), 'record').state).toEqual(noWarnings);
  });

  it('ANG-2: gives no warning for a part of 80% or more', () => {
    const [budget] = read({
      bills: [listrik],
      expenses: [expense('listrik', 400_000, '2026-12-21', '2026-12-19')],
    });

    expect(warningOf(budget!)).toBeNull();
  });

  it('ANG-2: gives a warning when only bills use more than the limit', () => {
    const [budget] = read({
      bills: [paid],
      expenses: [expense('listrik', 500_000, '2026-12-21', '2026-12-19')],
    });

    expect(warningOf(budget!)).toBe('reached');
  });

  it('ANG-2: gives the usual warnings after one expense that pays no bill', () => {
    const other = (amount: number) =>
      read({ bills: [listrik], expenses: [expense('listrik', amount)] })[0]!;
    const over = read({ bills: [paid], expenses: [billExpense, expense('listrik', 40_000)] })[0]!;
    const full = read({
      bills: [listrik],
      expenses: [
        expense('listrik', 400_000, '2026-12-21', '2026-12-19'),
        expense('listrik', 85_000),
      ],
    })[0]!;

    expect(warningOf(other(400_000))).toBe('near');
    expect(warningOf(full)).toBe('reached');
    expect(warningOf(over)).toBe('reached');
  });

  it('ANG-2: an expense of a different period keeps the budget without a warning', () => {
    const [budget] = read({
      bills: [paid],
      expenses: [billExpense, expense('listrik', 40_000, '2026-11-24')],
    });

    expect(warningOf(budget!)).toBeNull();
  });

  it('ANG-2: gives the usual warnings with a limit of the user', () => {
    const rumah = billOf({ id: 'listrik', day: 19, amount: 485_000, category: 'rumah' });
    const [budget] = read({
      bills: [{ ...rumah, payments: [payment('listrik', '2026-12', 485_000)] }],
      limits: [limit('rumah', 1_000_000)],
      expenses: [expense('rumah', 395_000), expense('rumah', 485_000, '2026-12-21', '2026-12-19')],
    });
    const kept = read({
      bills: [billOf({ id: 'listrik', day: 19, amount: 485_000, term: { adds_to_limit: false } })],
      limits: [limit('listrik', 485_000)],
      expenses: [billExpense],
    });

    expect(budget).toMatchObject({ limit: rupiah(1_485_000), used: rupiah(880_000) });
    expect(warningOf(kept[0]!)).toBe('reached');
  });

  it('ANG-2: a bill in a budget with a limit of the user that keeps it gives 88%', () => {
    const rumah = billOf({
      id: 'listrik',
      day: 19,
      amount: 485_000,
      category: 'rumah',
      term: { adds_to_limit: false },
    });
    const [budget] = read({
      bills: [rumah],
      limits: [limit('rumah', 1_000_000)],
      expenses: [expense('rumah', 395_000), expense('rumah', 485_000, '2026-12-21', '2026-12-19')],
    });

    expect(budgetUse(budget!)).toMatchObject({ percentage: 88, left: rupiah(120_000) });
    expect(warningOf(budget!)).toBe('near');
  });
});

describe('budgets that need action', () => {
  const limits = [
    limit('makan', 2_500_000),
    limit('belanja', 1_800_000),
    limit('transportasi', 1_200_000),
    limit('hiburan', 1_000_000),
  ];
  const spent = [
    expense('hiburan', 420_000),
    expense('belanja', 1_548_000),
    expense('makan', 2_680_000),
    expense('transportasi', 860_000),
  ];
  const rowsOf = (budgets: readonly BillBudget[]) =>
    budgetsThatNeedAction(budgets).map((budget) => {
      const { percentage, left, excess } = budgetUse(budget);
      return [budget.categoryId, percentage, left, excess];
    });

  it('ANG-11: shows two categories, the higher percentage first', () => {
    expect(rowsOf(read({ limits, expenses: spent }))).toEqual([
      ['makan', 107, zeroMoney, rupiah(180_000)],
      ['belanja', 86, rupiah(252_000), zeroMoney],
    ]);
  });

  it('ANG-11: shows three categories after the move', () => {
    const moved = [
      limit('makan', 2_500_000, 180_000),
      limits[1]!,
      limit('transportasi', 1_200_000, -180_000),
      limits[3]!,
    ];

    expect(rowsOf(read({ limits: moved, expenses: spent })).map((row) => row.slice(0, 2))).toEqual([
      ['makan', 100],
      ['belanja', 86],
      ['transportasi', 84],
    ]);
  });

  it('UMUM-3: shows no row below 80% and without a limit', () => {
    const expenses = [expense('makan', 1_999_999), expense('lain', 5_000_000)];

    expect(rowsOf(read({ limits, expenses }))).toEqual([]);
    expect(lateDues([], '2026-12-21')).toEqual([]);
  });

  it('TAG-4: counts a late bill with the two categories', () => {
    const late = lateDues(dueStates(listrik, '2026-12-21'), '2026-12-21');
    const budgets = read({ bills: [listrik], limits, expenses: spent });

    expect(late).toMatchObject([{ date: '2026-12-19', amount: rupiah(485_000) }]);
    expect(late.length + budgetsThatNeedAction(budgets).length).toBe(3);
  });

  it('TAG-12: does not show a paid bill in its own budget', () => {
    const paid = { ...motor, payments: [payment('motor', '2026-11', 620_000)] };
    const budgets = read({
      bills: [paid],
      expenses: [expense('motor', 620_000, '2026-11-30', '2026-11-30')],
    });

    expect(rowsOf(budgets)).toEqual([]);
  });

  it('ANG-11: shows a budget with only bills over its limit', () => {
    const paid = { ...listrik, payments: [payment('listrik', '2026-12', 485_000)] };
    const budgets = read({
      bills: [paid],
      expenses: [
        expense('listrik', 485_000, '2026-12-21', '2026-12-19'),
        expense('listrik', 40_000),
      ],
    });

    expect(rowsOf(budgets)).toEqual([['listrik', 108, zeroMoney, rupiah(40_000)]]);
  });
});
