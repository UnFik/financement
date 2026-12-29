import type { LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  canRefund,
  expenseChangeProblems,
  refundLeft,
  refundProblems,
  refundsAfterChange,
} from './refundRules';

const today = '2026-12-21';
const part = (categoryId: string, whole: number) => ({ categoryId, amount: rupiah(whole) });
const refund = (categoryId: string, whole: number, date: LocalDate = today) => ({
  ...part(categoryId, whole),
  date,
});
const single = (whole: number, date: LocalDate = '2026-12-10', categoryId = 'groceries') => ({
  date,
  parts: [part(categoryId, whole)],
});
const split = (food: number, house: number) => ({
  date: '2026-12-10' as const,
  parts: [part('food', food), part('house', house)],
});
const tooMuch = (whole: number) => [
  { field: 'amount', problem: 'more_than_left', maximum: rupiah(whole) },
];

describe('amount of a refund', () => {
  const expense = single(300_000);
  const others = [refund('groceries', 100_000)];
  const check = (whole: number) =>
    refundProblems(expense, others, refund('groceries', whole), today);

  it('ANG-8: accepts Rp 200.000 and refuses Rp 200.001', () => {
    expect(refundLeft(expense, others)).toEqual([part('groceries', 200_000)]);
    expect(check(200_001)).toEqual(tooMuch(200_000));
    expect(check(200_000)).toEqual([]);
  });

  it('ANG-8: refuses an amount that is not more than Rp 0', () => {
    expect(check(0)).toEqual([{ field: 'amount', problem: 'not_positive' }]);
    expect(check(-1)).toEqual([{ field: 'amount', problem: 'not_positive' }]);
    expect(check(1)).toEqual([]);
  });

  it('ANG-8: offers no new refund when all money came back', () => {
    expect(canRefund(expense, others)).toBe(true);
    expect(canRefund(expense, [...others, refund('groceries', 200_000)])).toBe(false);
  });

  it('ANG-8: refuses an expense of Rp 90.000 after a refund of Rp 100.000', () => {
    expect(expenseChangeProblems(expense, single(90_000), others)).toEqual([
      { field: 'amount', categoryId: 'groceries', cameBack: rupiah(100_000) },
    ]);
    expect(expenseChangeProblems(expense, single(100_000), others)).toEqual([]);
  });

  it('ANG-8: refuses to restore Rp 200.000 when only Rp 150.000 can come back', () => {
    const active = [refund('groceries', 150_000)];
    const restored = refund('groceries', 200_000);
    expect(refundProblems(expense, active, restored, today)).toEqual(tooMuch(150_000));
  });
});

describe('date of a refund', () => {
  const check = (date: LocalDate) =>
    refundProblems(
      single(300_000, '2026-11-20'),
      [],
      refund('groceries', 200_000, date),
      '2026-12-05',
    );

  it('TGL-1: accepts a date from the expense to today', () => {
    expect(check('2026-11-19')).toEqual([{ field: 'date', problem: 'before_expense' }]);
    expect(check('2026-11-20')).toEqual([]);
    expect(check('2026-12-05')).toEqual([]);
    expect(check('2026-12-06')).toEqual([{ field: 'date', problem: 'after_today' }]);
  });

  it('ANG-8: does not let the expense go after its first refund', () => {
    const before = single(300_000, '2026-12-10');
    const refunds = [
      refund('groceries', 10_000, '2026-12-14'),
      refund('groceries', 10_000, '2026-12-12'),
    ];
    expect(expenseChangeProblems(before, single(300_000, '2026-12-13'), refunds)).toEqual([
      { field: 'date', latestDate: '2026-12-12' },
    ]);
    expect(expenseChangeProblems(before, single(300_000, '2026-12-12'), refunds)).toEqual([]);
  });
});

describe('category of a refund', () => {
  const expense = split(70_000, 30_000);

  it('R-4.1: subtracts Rp 20.000 only from the part "Rumah"', () => {
    const house = refund('house', 20_000);
    expect(refundProblems(expense, [], house, today)).toEqual([]);
    expect(refundLeft(expense, [house])).toEqual([part('food', 70_000), part('house', 10_000)]);
  });

  it('R-4.1: refuses Rp 40.000 for a part of Rp 30.000', () => {
    expect(refundProblems(expense, [], refund('house', 40_000), today)).toEqual(tooMuch(30_000));
    expect(refundProblems(expense, [], refund('house', 30_000), today)).toEqual([]);
  });

  it('R-4.1: needs a part of the expense', () => {
    const missing = [{ field: 'category', problem: 'missing' }];
    const input = { categoryId: null, amount: rupiah(20_000), date: today } as const;
    expect(refundProblems(expense, [], input, today)).toEqual(missing);
    expect(refundProblems(expense, [], refund('fun', 20_000), today)).toEqual(missing);
  });

  it('R-4.1: refuses to remove a part or make it smaller than its refund', () => {
    const refunds = [refund('house', 20_000)];
    const problem = [{ field: 'amount', categoryId: 'house', cameBack: rupiah(20_000) }];
    const removed = { date: expense.date, parts: [part('food', 100_000)] };
    expect(expenseChangeProblems(expense, removed, refunds)).toEqual(problem);
    expect(expenseChangeProblems(expense, split(90_000, 10_000), refunds)).toEqual(problem);
    expect(expenseChangeProblems(expense, split(80_000, 20_000), refunds)).toEqual([]);
  });

  it('ANG-6: gives a refund the new category of its expense', () => {
    const before = single(300_000);
    const after = single(300_000, '2026-12-10', 'fun');
    const refunds = [refund('groceries', 100_000)];
    expect(refundsAfterChange(before, after, refunds)).toEqual([refund('fun', 100_000)]);
    expect(expenseChangeProblems(before, after, refunds)).toEqual([]);
  });
});
