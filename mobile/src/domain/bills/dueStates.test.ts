import { rupiah } from '@/domain/money';
import { daysBetween } from '@/domain/localDate';
import type { BillData, BillPayment } from './billDues';
import { changeFromDue, changeThisDue, type EditFromDue } from './billEdits';
import type { BillTerm, BillValues, DueValues, MonthKey } from './billValues';
import {
  dueStates,
  installmentProgress,
  offersEstimate,
  ownAmountAfterPayment,
  smallestPaymentCount,
} from './dueStates';

const sen = (whole: number) => rupiah(whole).amount;

const term = (from: MonthKey, day: number, amount: number | null, changing = false): BillTerm => ({
  from,
  first: from,
  day,
  kind: 'monthly',
  name: 'Internet',
  is_changing: changing,
  amount: amount === null ? null : sen(amount),
  category_id: 'internet',
  adds_to_limit: true,
  reminder: 3,
});

const billOf = (values: Partial<BillValues>, rest: Partial<BillData> = {}): BillData => ({
  id: 'internet',
  values: {
    terms: [term('2026-11', 25, 350_000)],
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

const payment = (
  key: MonthKey,
  amount: number,
  { total = null as number | null, known = [] as readonly string[], id = `payment-${key}` } = {},
): BillPayment => ({
  id,
  values: {
    bill_id: 'internet',
    due_key: key,
    record_id: `record-${id}`,
    total: total === null ? null : sen(total),
    known,
    created_at: 1,
  },
  amount: sen(amount),
  paidOn: '2026-12-21',
  isInTrash: false,
  firstPlace: null,
});

const rows = (bill: BillData, until: `${number}-${number}-${number}` = '2027-01-31') =>
  dueStates(bill, until).map(({ date, amount }) => [date, amount]);

const edit = (bill: BillData, rest: Partial<EditFromDue> & Pick<EditFromDue, 'term'>) => {
  const { values, changes } = changeFromDue(bill, {
    key: '2026-12',
    payments: bill.values.payments,
    now: 5,
    ...rest,
  });
  const untouched = bill.changes.filter(
    ({ due_key }) => !changes.some((change) => change.due_key === due_key),
  );
  return { ...bill, values, changes: [...untouched, ...changes] };
};

const ownChange = (key: MonthKey, fields: Partial<DueValues>): DueValues =>
  changeThisDue(undefined, { bill_id: 'internet', due_key: key }, fields, 2);

describe('amount of a due date', () => {
  it('TAG-18: a typed estimate is the amount until the first payment', () => {
    const bill = billOf({ terms: [term('2026-12', 25, 620_000, true)] });

    expect(dueStates(bill, '2027-01-31')).toMatchObject([
      { amount: rupiah(620_000), isEstimate: true },
      { amount: rupiah(620_000), isEstimate: true },
    ]);
  });

  it('TAG-18: a changing bill without an estimate has no amount', () => {
    const bill = billOf({ terms: [term('2026-12', 25, null, true)] });

    expect(dueStates(bill, '2026-12-31')).toMatchObject([
      { amount: null, left: null, isEstimate: false, isPaid: false },
    ]);
  });

  it('TAG-18: a credit card bill has no estimate', () => {
    expect(offersEstimate(null)).toBe(false);
    expect(offersEstimate('internet')).toBe(true);
  });

  it('TAG-18: the higher amount of a payment is the next estimate', () => {
    const bill = billOf(
      { terms: [term('2026-12', 19, 485_000, true)] },
      { payments: [payment('2026-12', 512_000)] },
    );

    expect(dueStates(bill, '2027-01-31')).toMatchObject([
      { amount: rupiah(512_000), isEstimate: false, isPaid: true },
      { amount: rupiah(512_000), isEstimate: true },
    ]);
  });

  it('TAG-18: the first amount is the next estimate', () => {
    const bill = billOf(
      { terms: [term('2026-12', 19, null, true)] },
      { payments: [payment('2026-12', 96_000)] },
    );

    expect(rows(bill)).toEqual([
      ['2026-12-19', rupiah(96_000)],
      ['2027-01-19', rupiah(96_000)],
    ]);
  });

  it('TAG-18: the total of a partial payment is the amount of the due date', () => {
    const bill = billOf(
      { terms: [term('2026-12', 19, 485_000, true)] },
      { payments: [payment('2026-12', 200_000, { total: 500_000 })] },
    );

    expect(dueStates(bill, '2026-12-31')[0]).toMatchObject({
      amount: rupiah(500_000),
      left: rupiah(300_000),
      isPartlyPaid: true,
    });
  });

  it('TAG-18: a payment replaces the own amount of a changing bill only', () => {
    expect(ownAmountAfterPayment({ isChanging: true, ownAmount: sen(400_000) }, 7)).toBe(7);
    expect(ownAmountAfterPayment({ isChanging: true, ownAmount: null }, 7)).toBeNull();
    expect(ownAmountAfterPayment({ isChanging: false, ownAmount: sen(400_000) }, 7)).toBeNull();
  });
});

describe('order of the estimate', () => {
  const changingTerm = (from: MonthKey, amount: number | null) => term(from, 19, amount, true);
  const amountsOf = (bill: BillData) =>
    dueStates(bill, '2027-02-28').map(({ key, amount }) => [key, amount]);

  it('TAG-18: the newest payment of the term wins over the typed estimate', () => {
    const bill = billOf(
      { terms: [changingTerm('2026-11', 400_000)] },
      { payments: [payment('2026-11', 450_000), payment('2026-12', 470_000)] },
    );

    expect(amountsOf(bill)[2]).toEqual(['2027-01', rupiah(470_000)]);
  });

  it('TAG-18: the typed estimate wins over a payment before the term', () => {
    const bill = billOf(
      { terms: [changingTerm('2026-11', 400_000), changingTerm('2026-12', 500_000)] },
      { payments: [payment('2026-11', 450_000)] },
    );

    expect(amountsOf(bill)[1]).toEqual(['2026-12', rupiah(500_000)]);
  });

  it('TAG-18: a term without an estimate uses the newest payment before its start', () => {
    const bill = billOf(
      { terms: [changingTerm('2026-11', null), changingTerm('2026-12', null)] },
      { payments: [payment('2026-11', 450_000)] },
    );

    expect(amountsOf(bill)[1]).toEqual(['2026-12', rupiah(450_000)]);
  });

  it('TAG-18: a paid later date does not replace the typed estimate of an earlier date', () => {
    const bill = billOf(
      { terms: [changingTerm('2026-12', 400_000)] },
      { payments: [payment('2027-01', 500_000)] },
    );

    expect(amountsOf(bill)).toEqual([
      ['2026-12', rupiah(400_000)],
      ['2027-01', rupiah(500_000)],
      ['2027-02', rupiah(500_000)],
    ]);
  });

  it('TAG-18: a paid later date does not change the estimate from before the term', () => {
    const terms = [changingTerm('2026-11', null), changingTerm('2026-12', null)];
    const bill = billOf(
      { terms },
      { payments: [payment('2026-11', 450_000), payment('2027-01', 500_000)] },
    );

    expect(amountsOf(bill)[1]).toEqual(['2026-12', rupiah(450_000)]);
  });

  it('TAG-18: a paid later date gives no amount to a date without a source', () => {
    const bill = billOf(
      { terms: [changingTerm('2026-12', null)] },
      { payments: [payment('2027-01', 500_000)] },
    );

    expect(amountsOf(bill)[0]).toEqual(['2026-12', null]);
  });
});

describe('paid and left', () => {
  const installment = (payments: readonly BillPayment[] = []) =>
    billOf({ terms: [term('2026-09', 31, 620_000)], payments: 12 }, { payments });
  const three = (['2026-09', '2026-10', '2026-11'] as const).map((key) => payment(key, 620_000));
  const part = payment('2026-12', 300_000, { id: 'part' });
  const rest = payment('2026-12', 320_000, { id: 'rest', known: ['part'] });
  const progress = (bill: BillData, until = '2027-01-24' as const) =>
    installmentProgress(dueStates(bill, until), 12);
  const fourth = (bill: BillData) => dueStates(bill, '2027-01-24')[3];

  it('TAG-7: shows installment 4 of 12', () => {
    expect(progress(installment(three))).toEqual({ current: 4, paid: 3, partly: 0, open: 9 });
    expect(fourth(installment(three))).toMatchObject({
      amount: rupiah(620_000),
      date: '2026-12-31',
    });
  });

  it('TAG-7: shows installment 5 after installment 4 is paid', () => {
    const bill = installment([...three, payment('2026-12', 620_000)]);

    expect(progress(bill)).toEqual({ current: 5, paid: 4, partly: 0, open: 8 });
    expect(dueStates(bill, '2027-01-31')[4]?.date).toBe('2027-01-31');
  });

  it('TAG-7: has 12 paid after the last payment and 11 after it is taken back', () => {
    const all = dueStates(installment(), '2027-08-31').map(({ key }) => payment(key, 620_000));
    const back = installment(all.slice(0, 11));

    expect(progress(installment(all))).toEqual({ current: 12, paid: 12, partly: 0, open: 0 });
    expect(progress(back)).toEqual({ current: 12, paid: 11, partly: 0, open: 1 });
    expect(dueStates(back, '2027-08-31').at(-1)).toMatchObject({
      date: '2027-08-31',
      isPaid: false,
    });
  });

  it('TAG-8: a part leaves the rest and the rest pays the date', () => {
    expect(fourth(installment([...three, part]))).toMatchObject({
      left: rupiah(320_000),
      isPaid: false,
      isPartlyPaid: true,
    });
    expect(progress(installment([...three, part]))).toEqual({
      current: 4,
      paid: 3,
      partly: 1,
      open: 8,
    });
    expect(fourth(installment([...three, part, rest]))).toMatchObject({
      paidAmount: rupiah(620_000),
      left: rupiah(0),
      isPaid: true,
    });
  });

  it('TAG-8: a part of a late bill stays late with the rest', () => {
    const late = fourth(installment([...three, part]))!;

    expect(daysBetween(late.date, '2027-01-02')).toBe(2);
    expect(late.left).toEqual(rupiah(320_000));
  });

  it('TAG-3: a lower amount of the record leaves a rest', () => {
    const bill = installment([...three, payment('2026-12', 600_000)]);

    expect(fourth(bill)).toMatchObject({ left: rupiah(20_000), isPaid: false });
  });

  it('a lower amount of the bill after a payment has no negative rest', () => {
    const bill = billOf({}, { payments: [payment('2026-11', 400_000)] });

    expect(dueStates(bill, '2026-11-30')[0]).toMatchObject({ left: rupiah(0), isPaid: true });
  });
});

describe('change of a repeated bill', () => {
  const paidNovember = billOf({}, { payments: [payment('2026-11', 350_000)] });

  it('TAG-6: only this period', () => {
    const bill = {
      ...paidNovember,
      changes: [ownChange('2026-12', { amount: sen(375_000) })],
    };

    expect(rows(bill)).toEqual([
      ['2026-11-25', rupiah(350_000)],
      ['2026-12-25', rupiah(375_000)],
      ['2027-01-25', rupiah(350_000)],
    ]);
  });

  it('TAG-6: this period and later keeps the history', () => {
    const bill = edit(paidNovember, { term: term('2026-12', 25, 375_000) });

    expect(rows(bill)).toEqual([
      ['2026-11-25', rupiah(350_000)],
      ['2026-12-25', rupiah(375_000)],
      ['2027-01-25', rupiah(375_000)],
    ]);
    expect(dueStates(bill, '2027-01-31')[0]?.paidAmount).toEqual(rupiah(350_000));
  });

  it('D-7: a different day for this period keeps day 25 for the next one', () => {
    const bill = { ...paidNovember, changes: [ownChange('2026-12', { date: '2026-12-28' })] };

    expect(dueStates(bill, '2027-01-31').map(({ date }) => date)).toEqual([
      '2026-11-25',
      '2026-12-28',
      '2027-01-25',
    ]);
  });

  it('TAG-6: a paid later date keeps its date and amount', () => {
    const paidLater = billOf({}, { payments: [payment('2027-01', 350_000)] });
    const bill = edit(paidLater, { term: term('2026-12', 28, 375_000) });

    expect(rows(bill)).toEqual([
      ['2026-11-25', rupiah(350_000)],
      ['2026-12-28', rupiah(375_000)],
      ['2027-01-25', rupiah(350_000)],
    ]);
    expect(dueStates(bill, '2027-01-31')[2]?.isPaid).toBe(true);
  });

  it('TAG-6: clears the own change of this date and keeps those of later dates', () => {
    const skipped = ownChange('2026-12', { amount: sen(1), is_skipped: true });
    const later = ownChange('2027-01', { amount: sen(2) });
    const bill = edit(
      { ...paidNovember, changes: [skipped, later] },
      { term: term('2026-12', 25, 375_000) },
    );

    expect(bill.changes).toEqual([
      later,
      {
        bill_id: 'internet',
        due_key: '2026-12',
        is_skipped: true,
        created_at: 2,
        updated_at: 5,
      },
    ]);
    expect(bill.values.updated_at).toBe(5);
  });

  it('removes the terms from the same key or later', () => {
    const terms = [term('2026-11', 25, 1), term('2026-12', 25, 2), term('2027-03', 25, 3)];
    const bill = edit(billOf({ terms }), { term: term('2026-12', 25, 4) });

    expect(bill.values.terms.map(({ from, amount }) => [from, amount])).toEqual([
      ['2026-11', sen(1)],
      ['2026-12', sen(4)],
    ]);
  });

  it('a one-time bill moves to its new date with the same key', () => {
    const once = billOf({ terms: [{ ...term('2026-12', 25, 350_000), kind: 'once' }] });
    const bill = edit(once, {
      term: { ...term('2026-12', 3, 350_000), kind: 'once', first: '2027-02' },
    });

    expect(dueStates(bill, '2027-12-31')).toMatchObject([{ key: '2026-12', date: '2027-02-03' }]);
  });

  it('TAG-7: refuses a number of payments below the paid and partly paid dates', () => {
    const payments = [payment('2026-11', 350_000), payment('2026-12', 1)];
    const bill = billOf({ payments: 12 }, { payments });

    expect(smallestPaymentCount(dueStates(bill, '2026-12-31'))).toBe(2);
    expect(() => edit(bill, { term: term('2026-12', 25, 350_000), payments: 1 })).toThrow(
      'input_invalid',
    );
    expect(edit(bill, { term: term('2026-12', 25, 350_000), payments: 2 }).values.payments).toBe(2);
  });

  it('has no number of payments for a bill that is not monthly', () => {
    const bill = edit(billOf({ payments: 12 }), {
      term: { ...term('2026-12', 25, 350_000), kind: 'yearly' },
    });

    expect(bill.values.payments).toBeNull();
  });
});
