import { money, rupiah } from '@/domain/money';
import { amountProblem, partsProblem } from './entryAmount';

const part = (categoryId: string, whole: number) => ({ categoryId, amount: rupiah(whole) });

describe('entry amount', () => {
  it('CAT-2: accepts an amount above zero, up to the largest amount', () => {
    expect(amountProblem(rupiah(0))).toBe('not_positive');
    expect(amountProblem(rupiah(-1))).toBe('not_positive');
    expect(amountProblem(rupiah(1))).toBeUndefined();
    expect(amountProblem(rupiah(999_999_999_999))).toBeUndefined();
    expect(amountProblem(money(99_999_999_999_901))).toBe('too_large');
  });

  it('R-4.2: accepts only a complete split', () => {
    const total = rupiah(100_000);
    const food = part('food', 70_000);
    expect(partsProblem(total, [food, part('house', 30_000)])).toBeUndefined();
    expect(partsProblem(total, [part('food', 100_000)])).toBe('too_few');
    expect(partsProblem(total, [food, part('food', 30_000)])).toBe('category_twice');
    expect(partsProblem(total, [part('food', 100_000), part('house', 0)])).toBe('not_positive');
    expect(partsProblem(total, [part('food', 60_000), part('house', 30_000)])).toBe(
      'sum_different',
    );
    expect(partsProblem(total, [part('food', 60_000), part('house', 39_999)])).toBe(
      'sum_different',
    );
    expect(partsProblem(total, [food, part('house', 40_000)])).toBe('sum_different');
  });
});
