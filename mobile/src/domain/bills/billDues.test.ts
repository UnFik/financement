import { daysBetween, type LocalDate } from '@/domain/localDate';
import type { StartDayHistory } from '@/domain/period';
import { skipDue, takeSkipBack } from './billChanges';
import { billDues, stoppedFrom, type BillData, type BillPayment } from './billDues';
import type { BillTerm, BillValues, DueValues, MonthKey } from './billValues';

const START_DAY_25: StartDayHistory = [
  { startDay: 25, from: '2026-01-25', transitionStart: '2026-01-01' },
];

const monthly = (from: MonthKey, day: number): BillTerm => ({
  from,
  first: from,
  day,
  kind: 'monthly',
  name: 'Listrik',
  is_changing: false,
  amount: 48_500_000,
  category_id: 'listrik',
  adds_to_limit: true,
  reminder: 3,
});

const billOf = (values: Partial<BillValues>, rest: Partial<BillData> = {}): BillData => ({
  id: 'listrik',
  values: {
    terms: [monthly('2026-12', 19)],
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

const payment = (key: MonthKey, rest: Partial<BillPayment> = {}): BillPayment => ({
  id: `payment-${key}`,
  values: {
    bill_id: 'listrik',
    due_key: key,
    record_id: `record-${key}`,
    total: null,
    known: [],
    created_at: 1,
  },
  amount: 48_500_000,
  paidOn: '2026-12-21',
  isInTrash: false,
  firstPlace: null,
  ...rest,
});

const skip = (key: MonthKey): DueValues =>
  skipDue(undefined, { bill_id: 'listrik', due_key: key }, 1);

const dates = (bill: BillData, until: LocalDate) => billDues(bill, until).map(({ date }) => date);

const installment = (rest: Partial<BillData> = {}) =>
  billOf({ terms: [monthly('2026-09', 31)], payments: 12 }, rest);

describe('due dates of a bill', () => {
  it('TAG-4: the next date is there after a payment', () => {
    const dues = billDues(billOf({}, { payments: [payment('2026-12')] }), '2027-01-24');

    expect(dues.map(({ date, payments }) => [date, payments.length])).toEqual([
      ['2026-12-19', 1],
      ['2027-01-19', 0],
    ]);
  });

  it('TAG-4: one year without the app loses no date', () => {
    const bill = billOf({ terms: [monthly('2026-12', 25)] });
    const year = dates(bill, '2027-11-30');

    expect(year).toHaveLength(12);
    expect(year.slice(0, 3)).toEqual(['2026-12-25', '2027-01-25', '2027-02-25']);
    expect(year.at(-1)).toBe('2027-11-25');
    expect(year.slice(0, 2).map((date) => daysBetween(date, '2027-02-20'))).toEqual([57, 26]);
  });

  it('gives one date each year for a yearly bill and one date for a one-time bill', () => {
    const yearly = billOf({ terms: [{ ...monthly('2027-03', 15), kind: 'yearly' }] });
    const once = billOf({ terms: [{ ...monthly('2027-03', 15), kind: 'once' }] });

    expect(dates(yearly, '2029-12-31')).toEqual(['2027-03-15', '2028-03-15', '2029-03-15']);
    expect(dates(once, '2029-12-31')).toEqual(['2027-03-15']);
  });

  it('uses each term from its key and does not repeat a date', () => {
    const bill = billOf({ terms: [monthly('2026-12', 19), monthly('2027-02', 5)] });

    expect(dates(bill, '2027-03-31')).toEqual([
      '2026-12-19',
      '2027-01-19',
      '2027-02-05',
      '2027-03-05',
    ]);
  });
});

describe('skip of a due date', () => {
  it('TAG-4: closes only this date', () => {
    const dues = billDues(billOf({}, { changes: [skip('2026-12')] }), '2027-01-24');

    expect(dues.map(({ date, isSkipped }) => [date, isSkipped])).toEqual([
      ['2026-12-19', true],
      ['2027-01-19', false],
    ]);
  });

  it('TAG-4: the date is open again with its own changes after the skip is taken back', () => {
    const moved: DueValues = { ...skip('2026-12'), date: '2026-12-22', amount: 50_000_000 };
    const bill = billOf({}, { changes: [takeSkipBack(moved, 2)] });
    const [due] = billDues(bill, '2026-12-31');

    expect(due).toMatchObject({ date: '2026-12-22', ownAmount: 50_000_000, isSkipped: false });
  });

  it('two taps make one change', () => {
    const skipped = skip('2026-12');
    const back = takeSkipBack(skipped, 2);

    expect(skipDue(skipped, { bill_id: 'listrik', due_key: '2026-12' }, 3)).toBe(skipped);
    expect(takeSkipBack(back, 3)).toBe(back);
    expect(back).toMatchObject({ is_skipped: false, created_at: 1, updated_at: 2 });
  });

  it('a later paid date stays paid after the skip is taken back', () => {
    const bill = billOf(
      {},
      { changes: [takeSkipBack(skip('2026-12'), 2)], payments: [payment('2027-01')] },
    );
    const dues = billDues(bill, '2027-01-24');

    expect(dues.map(({ key, isSkipped, payments }) => [key, isSkipped, payments.length])).toEqual([
      ['2026-12', false, 0],
      ['2027-01', false, 1],
    ]);
  });

  it('a date after the stop keeps its skip in the history and cannot be opened again', () => {
    const bill = billOf({ stopped_from: '2026-12-25' }, { changes: [skip('2027-01')] });
    const dues = billDues(bill, '2027-01-24');

    expect(
      dues.map(({ date, isSkipped, canTakeSkipBack }) => [date, isSkipped, canTakeSkipBack]),
    ).toEqual([
      ['2026-12-19', false, false],
      ['2027-01-19', true, false],
    ]);
  });

  it('a payment wins over a skip', () => {
    const bill = billOf({}, { changes: [skip('2026-12')], payments: [payment('2026-12')] });

    expect(billDues(bill, '2026-12-31')[0]).toMatchObject({
      isSkipped: false,
      canTakeSkipBack: false,
    });
  });
});

describe('stop of a bill', () => {
  it('TAG-16: keeps the date of this period and has no date from the next period', () => {
    const stopped_from = stoppedFrom('2026-12-21', START_DAY_25);

    expect(stopped_from).toBe('2026-12-25');
    expect(dates(billOf({ stopped_from }), '2027-06-30')).toEqual(['2026-12-19']);
  });

  it('TAG-16: keeps the three payments of the history', () => {
    const payments = [payment('2026-10'), payment('2026-11'), payment('2026-12')];
    const bill = billOf(
      { terms: [monthly('2026-10', 19)], stopped_from: '2026-12-25' },
      { payments },
    );

    expect(billDues(bill, '2027-06-30').flatMap((due) => due.payments)).toEqual(payments);
  });

  it('keeps a paid or skipped date that the stop removes, and drops it without them', () => {
    const stopped_from: LocalDate = '2026-12-25';
    const paid = billOf({ stopped_from }, { payments: [payment('2027-02')] });
    const inTrash = billOf(
      { stopped_from },
      { payments: [payment('2027-02', { isInTrash: true })] },
    );

    expect(dates(paid, '2026-12-31')).toEqual(['2026-12-19', '2027-02-19']);
    expect(dates(inTrash, '2026-12-31')).toEqual(['2026-12-19']);
  });
});

describe('number of payments', () => {
  it('TAG-7: an installment has exactly 12 dates', () => {
    const dues = billDues(installment(), '2028-12-31');

    expect(dues).toHaveLength(12);
    expect(dues.map(({ number }) => number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect([dues[0]?.date, dues.at(-1)?.date]).toEqual(['2026-09-30', '2027-08-31']);
  });

  it('TAG-7: installment 4 is on 31 December 2026', () => {
    const paid = (['2026-09', '2026-10', '2026-11'] as const).map((key) => payment(key));
    const open = billDues(installment({ payments: paid }), '2027-01-24').find(
      ({ payments }) => payments.length === 0,
    );

    expect(open).toMatchObject({ number: 4, date: '2026-12-31' });
  });

  it('TAG-7: the last date is open again when its payment goes to the trash', () => {
    const paid = billDues(installment(), '2027-08-31').map(({ key }) =>
      payment(key, { isInTrash: key === '2027-08' }),
    );
    const open = billDues(installment({ payments: paid }), '2027-09-30').filter(
      ({ payments }) => payments.length === 0,
    );

    expect(open.map(({ date }) => date)).toEqual(['2027-08-31']);
  });
});
