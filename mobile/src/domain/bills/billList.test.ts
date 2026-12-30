import { daysBetween, type LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodAt, type StartDayHistory } from '@/domain/period';
import { skipDue, takeSkipBack } from './billChanges';
import type { BillData, BillPayment } from './billDues';
import { billShares, usedInPeriod } from './billLimits';
import { lateDues, upcomingDues } from './billList';
import type { BillTerm, BillValues, DueValues, MonthKey } from './billValues';
import { dueStates, installmentProgress } from './dueStates';

const START_DAY_1: StartDayHistory = [];
const START_DAY_25: StartDayHistory = [
  { startDay: 25, from: '2026-01-25', transitionStart: '2026-01-01' },
];

const term = (from: MonthKey, day: number, rest: Partial<BillTerm> = {}): BillTerm => ({
  from,
  first: from,
  day,
  kind: 'monthly',
  name: 'Listrik',
  is_changing: false,
  amount: rupiah(485_000).amount,
  category_id: 'listrik',
  adds_to_limit: true,
  reminder: 3,
  ...rest,
});

const billOf = (values: Partial<BillValues> = {}, rest: Partial<BillData> = {}): BillData => ({
  id: 'listrik',
  values: {
    terms: [term('2026-12', 19)],
    payments: null,
    made_category: true,
    stopped_from: null,
    created_at: 0,
    updated_at: 0,
    ...values,
  },
  changes: [],
  payments: [],
  ...rest,
});

const payment = (key: MonthKey, amount = 485_000, paidOn: LocalDate = '2026-12-21') => ({
  id: `payment-${key}`,
  values: {
    bill_id: 'listrik',
    due_key: key,
    record_id: `record-${key}`,
    total: null,
    known: [],
    created_at: 1,
  },
  amount: rupiah(amount).amount,
  paidOn,
  isInTrash: false,
  firstPlace: null,
});

const skip = (key: MonthKey): DueValues =>
  skipDue(undefined, { bill_id: 'listrik', due_key: key }, 1);

const upcoming = (bill: BillData, today: LocalDate, history = START_DAY_25) =>
  upcomingDues(bill, today, history).map(({ date }) => date);

const late = (bill: BillData, today: LocalDate) => lateDues(dueStates(bill, today), today);

const limitIn = (bill: BillData, date: LocalDate) => {
  const period = periodAt(date, START_DAY_25);
  return billShares(dueStates(bill, period.end), period).get('listrik')?.all;
};

describe('next date of a bill', () => {
  it('TAG-4: the next date is in the list after a payment', () => {
    const paid = billOf({}, { payments: [payment('2026-12')] });

    expect(upcoming(paid, '2026-12-21')).toEqual(['2027-01-19']);
  });

  it('TAG-4: the next date is in the list after a skip', () => {
    const skipped = billOf({}, { changes: [skip('2026-12')] });

    expect(upcoming(skipped, '2026-12-21')).toEqual(['2027-01-19']);
  });

  it('TAG-4: the next date of an unpaid bill comes with its budget period', () => {
    expect(upcoming(billOf(), '2026-12-24')).toEqual([]);
    expect(upcoming(billOf(), '2026-12-25')).toEqual(['2027-01-19']);
  });

  it('TAG-4: no date is lost when the app was closed', () => {
    const internet = billOf({ terms: [term('2026-12', 25)] });
    const open = late(internet, '2027-02-20');

    expect(open.map(({ date }) => date)).toEqual(['2026-12-25', '2027-01-25']);
    expect(open.map(({ date }) => daysBetween(date, '2027-02-20'))).toEqual([57, 26]);
    expect(upcoming(internet, '2027-02-20', START_DAY_1)).toEqual(['2027-02-25']);
  });

  it('L-5: the first open date is in the list before its budget period', () => {
    const once = billOf({ terms: [term('2027-03', 15, { kind: 'once' })] });
    const monthly = billOf({ terms: [term('2027-03', 15)] });

    expect(upcoming(once, '2026-12-21')).toEqual(['2027-03-15']);
    expect(upcoming(monthly, '2026-12-21')).toEqual(['2027-03-15']);
  });

  it('L-5: the search for the first open date has no last day', () => {
    const farOnce = billOf({ terms: [term('2034-03', 15, { kind: 'once' })] });
    const paidYears = billOf(
      { terms: [term('2027-03', 15, { kind: 'yearly' })] },
      { payments: (['2027-03', '2028-03', '2029-03', '2030-03'] as const).map((k) => payment(k)) },
    );
    const skippedMonths = billOf(
      {},
      { changes: (['2026-12', '2027-01', '2027-02'] as const).map(skip) },
    );

    expect(upcoming(farOnce, '2026-12-21')).toEqual(['2034-03-15']);
    expect(upcoming(paidYears, '2026-12-21')).toEqual(['2031-03-15']);
    expect(upcoming(skippedMonths, '2026-12-21')).toEqual(['2027-03-19']);
  });

  it('TAG-4: the date of today is not late and is in the list', () => {
    expect(upcoming(billOf(), '2026-12-19')).toEqual(['2026-12-19']);
    expect(late(billOf(), '2026-12-19')).toEqual([]);
  });

  it('TAG-8: a part keeps the date open', () => {
    const partly = billOf({}, { payments: [payment('2026-12', 100_000)] });

    expect(upcoming(partly, '2026-12-19')).toEqual(['2026-12-19']);
    expect(upcoming(partly, '2026-12-24')).toEqual([]);
  });

  it('TAG-19: a paid one-time bill has no next date', () => {
    const once = billOf(
      { terms: [term('2026-12', 23, { kind: 'once' })] },
      { payments: [payment('2026-12')] },
    );

    expect(upcoming(once, '2026-12-21')).toEqual([]);
  });
});

describe('skip that is taken back', () => {
  const back = billOf({}, { changes: [takeSkipBack(skip('2026-12'), 2)] });

  it('TAG-4: the date is late again with its amount and its limit', () => {
    expect(late(back, '2026-12-21')).toMatchObject([
      { date: '2026-12-19', amount: rupiah(485_000) },
    ]);
    expect(limitIn(back, '2026-12-21')).toEqual(rupiah(485_000));
  });

  it('TAG-4: the date is paid after the skip is taken back', () => {
    const paid = { ...back, payments: [payment('2026-12')] };

    expect(dueStates(paid, '2026-12-24')).toMatchObject([{ isPaid: true }]);
    expect(upcoming(paid, '2026-12-21')).toEqual(['2027-01-19']);
  });

  it('TAG-4: only the date of the skip is late when a later date is paid', () => {
    const bill = { ...back, payments: [payment('2027-01')] };

    expect(late(bill, '2027-01-21').map(({ date }) => date)).toEqual(['2026-12-19']);
    expect(dueStates(bill, '2027-01-24')[1]).toMatchObject({ isPaid: true });
  });
});

describe('stop of a bill', () => {
  it('TAG-16: keeps the late date and its limit, and has no date or limit later', () => {
    const stopped = billOf({ stopped_from: '2026-12-25' });

    expect(late(stopped, '2026-12-21')).toMatchObject([
      { date: '2026-12-19', amount: rupiah(485_000) },
    ]);
    expect(limitIn(stopped, '2026-12-21')).toEqual(rupiah(485_000));
    expect(limitIn(stopped, '2026-12-25')).toBeUndefined();
    expect(late(stopped, '2027-03-01').map(({ date }) => date)).toEqual(['2026-12-19']);
    expect(upcoming(stopped, '2026-12-25')).toEqual([]);
  });
});

describe('installment', () => {
  const motor = (keys: readonly MonthKey[], extra: readonly BillPayment[] = []) =>
    billOf(
      { terms: [term('2026-09', 31, { amount: rupiah(620_000).amount })], payments: 12 },
      { payments: [...keys.map((key) => payment(key, 620_000, '2026-11-30')), ...extra] },
    );
  const three = ['2026-09', '2026-10', '2026-11'] as const;

  it('TAG-7: shows the next date and the paid day after installment 4', () => {
    const bill = motor(three, [payment('2026-12', 620_000, '2026-12-21')]);
    const states = dueStates(bill, '2027-01-31');

    expect(states[3]?.counted.map(({ paidOn }) => paidOn)).toEqual(['2026-12-21']);
    expect(installmentProgress(states, 12)).toEqual({ current: 5, paid: 4, partly: 0, open: 8 });
    expect(upcoming(bill, '2026-12-21')).toEqual(['2027-01-31']);
  });

  it('TAG-7: has no date and no limit after the last payment', () => {
    const all = dueStates(motor([]), '2027-08-31').map(({ key }) => key);
    const paid = motor(all);

    expect(all).toHaveLength(12);
    expect(upcoming(paid, '2027-08-31')).toEqual([]);
    expect(dueStates(paid, '2028-12-31')).toHaveLength(12);
    expect(limitIn(paid, '2027-09-25')).toBeUndefined();
  });

  it('TAG-13: the budget of the due period uses the full installment', () => {
    const bill = motor(three, [payment('2026-12', 620_000, '2026-12-21')]);
    const expense = {
      categoryId: 'listrik',
      amount: rupiah(620_000),
      date: '2026-12-21' as const,
      dueDate: '2026-12-31' as const,
    };
    const period = periodAt('2026-12-31', START_DAY_25);

    expect(limitIn(bill, '2026-12-31')).toEqual(rupiah(620_000));
    expect(usedInPeriod([expense], [], period).get('listrik')).toEqual(rupiah(620_000));
  });
});
