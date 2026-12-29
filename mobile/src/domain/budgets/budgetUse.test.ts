import { money, rupiah } from '@/domain/money';
import { budgetUse, totalUse, usedByCategory } from './budgetUse';

const part = (categoryId: string, whole: number) => ({ categoryId, amount: rupiah(whole) });
const budget = (used: number, limit: number) => ({ used: rupiah(used), limit: rupiah(limit) });
const useOf = (used: number, limit: number) => budgetUse(budget(used, limit));
const usedIn = (
  categoryId: string,
  expenses: readonly ReturnType<typeof part>[],
  refunds: readonly ReturnType<typeof part>[] = [],
) => usedByCategory(expenses, refunds).get(categoryId) ?? rupiah(0);

const food = budget(2_680_000, 2_500_000);
const groceries = budget(1_548_000, 1_800_000);
const transport = budget(860_000, 1_200_000);
const fun = budget(420_000, 1_000_000);

describe('budget use', () => {
  it('ANG-1: shows 25% and Rp 750.000 left after an expense of Rp 250.000', () => {
    const limit = rupiah(1_000_000);
    expect(budgetUse({ limit, used: usedIn('food', []) })).toMatchObject({
      percentage: 0,
      left: rupiah(1_000_000),
    });
    expect(budgetUse({ limit, used: usedIn('food', [part('food', 250_000)]) })).toEqual({
      limit,
      used: rupiah(250_000),
      left: rupiah(750_000),
      excess: rupiah(0),
      cameBack: rupiah(0),
      percentage: 25,
      level: 'below',
    });
  });

  it('ANG-1: does not count another category', () => {
    const used = usedIn('food', [part('food', 250_000), part('transport', 40_000)]);
    expect(budgetUse({ limit: rupiah(1_000_000), used })).toMatchObject({
      percentage: 25,
      left: rupiah(750_000),
    });
  });

  it('ANG-1: counts a purchase of Rp 300.000 with a credit card one time', () => {
    const used = usedIn('groceries', [part('groceries', 300_000)]);
    expect(budgetUse({ limit: rupiah(1_800_000), used })).toMatchObject({
      used: rupiah(300_000),
      left: rupiah(1_500_000),
    });
  });

  it('ANG-1: gives the amount back when the expense is in the trash', () => {
    const limit = rupiah(1_000_000);
    const uses = [[], [part('food', 250_000)]].map((expenses) =>
      budgetUse({ limit, used: usedIn('food', expenses) }),
    );
    expect(uses).toMatchObject([
      { percentage: 0, left: rupiah(1_000_000) },
      { percentage: 25, left: rupiah(750_000) },
    ]);
  });

  it('R-4.1: adds each part of a split expense to its own category', () => {
    const parts = [part('food', 70_000), part('house', 30_000)];
    expect(useOf(usedIn('food', parts).amount / 100, 1_000_000)).toMatchObject({
      percentage: 7,
      left: rupiah(930_000),
    });
    expect(useOf(usedIn('house', parts).amount / 100, 300_000)).toMatchObject({
      percentage: 10,
      left: rupiah(270_000),
    });
  });

  it('ANG-8: subtracts a refund from its category only', () => {
    const expenses = [part('house', 200_000), part('house', 30_000), part('food', 70_000)];
    const refunds = [part('house', 50_000)];
    expect(usedIn('house', expenses, refunds)).toEqual(rupiah(180_000));
    expect(usedIn('food', expenses, refunds)).toEqual(rupiah(70_000));
  });

  it('ANG-8: keeps the real sum when a refund is more than the use', () => {
    const limit = rupiah(500_000);
    const refund = [part('groceries', 200_000)];
    expect(budgetUse({ limit, used: usedIn('groceries', [], refund) })).toEqual({
      limit,
      used: rupiah(-200_000),
      left: rupiah(700_000),
      excess: rupiah(0),
      cameBack: rupiah(200_000),
      percentage: 0,
      level: 'below',
    });
    const used = usedIn('groceries', [part('groceries', 300_000)], refund);
    expect(budgetUse({ limit, used })).toMatchObject({
      used: rupiah(100_000),
      cameBack: rupiah(0),
      percentage: 20,
      left: rupiah(400_000),
    });
  });
});

describe('percentage', () => {
  it('UANG-5: rounds to 107%, 86%, 72% and 42%', () => {
    const percentages = [food, groceries, transport, fun].map((one) => budgetUse(one).percentage);
    expect(percentages).toEqual([107, 86, 72, 42]);
  });

  it('UANG-5: rounds a value in the middle away from zero', () => {
    expect(useOf(860_000, 800_000).percentage).toBe(108);
    expect(useOf(5, 1_000).percentage).toBe(1);
  });

  it('UANG-7: shows 80% at Rp 799.999 but stays below the threshold', () => {
    expect(useOf(799_999, 1_000_000)).toMatchObject({
      percentage: 80,
      left: rupiah(200_001),
      level: 'below',
    });
    expect(useOf(800_000, 1_000_000).level).toBe('near');
  });

  it('UANG-7: shows 100% at Rp 999.999 without an excess', () => {
    expect(useOf(999_999, 1_000_000)).toMatchObject({
      percentage: 100,
      left: rupiah(1),
      excess: rupiah(0),
      level: 'near',
    });
  });

  it('UANG-7: stays exact at the largest amount', () => {
    const limit = money(99_999_999_999_900);
    expect(budgetUse({ limit, used: money(79_999_999_999_919) }).level).toBe('below');
    expect(budgetUse({ limit, used: money(79_999_999_999_920) }).level).toBe('near');
    expect(budgetUse({ limit, used: money(99_999_999_999_899) }).level).toBe('near');
    expect(budgetUse({ limit, used: limit })).toMatchObject({ percentage: 100, level: 'reached' });
  });

  it('ANG-4: shows an excess of Rp 180.000 and nothing left', () => {
    expect(budgetUse(food)).toMatchObject({
      excess: rupiah(180_000),
      left: rupiah(0),
      level: 'reached',
    });
  });

  it('ANG-4: shows 100% and no excess exactly at the limit', () => {
    expect(useOf(500_000, 500_000)).toMatchObject({
      percentage: 100,
      left: rupiah(0),
      excess: rupiah(0),
      level: 'reached',
    });
  });

  it('ANG-10: shows a limit of Rp 0 without an error', () => {
    expect(useOf(0, 0)).toMatchObject({
      percentage: 0,
      left: rupiah(0),
      excess: rupiah(0),
      level: 'below',
    });
    expect(useOf(10_000, 0)).toMatchObject({
      percentage: null,
      excess: rupiah(10_000),
      level: 'reached',
    });
  });
});

describe('total use', () => {
  it('ANG-1: adds the four limits of the period', () => {
    expect(totalUse([food, groceries, transport, fun])).toMatchObject({
      limit: rupiah(6_500_000),
      used: rupiah(5_508_000),
      left: rupiah(992_000),
      percentage: 85,
    });
  });

  it('ANG-1: does not count a category without a limit', () => {
    const used = usedByCategory(
      [
        part('food', 2_680_000),
        part('groceries', 1_548_000),
        part('transport', 860_000),
        part('fun', 420_000),
        part('health', 200_000),
      ],
      [],
    );
    const limits = { food, groceries, transport, fun };
    const budgets = Object.entries(limits).map(([categoryId, { limit }]) => ({
      limit,
      used: used.get(categoryId)!,
    }));
    expect(totalUse(budgets).left).toEqual(rupiah(992_000));
  });

  it('ANG-4: shows the excess of the total', () => {
    expect(totalUse([budget(700_000, 500_000), budget(50_000, 100_000)])).toMatchObject({
      excess: rupiah(150_000),
      left: rupiah(0),
      percentage: 125,
    });
  });

  it('ANG-1: gives zero without a limit', () => {
    expect(totalUse([])).toMatchObject({ limit: rupiah(0), used: rupiah(0), percentage: 0 });
  });
});
