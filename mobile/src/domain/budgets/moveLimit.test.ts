import { rupiah } from '@/domain/money';
import { totalUse } from './budgetUse';
import {
  budgetsOverLimit,
  categoryUse,
  limitOf,
  moveLimit,
  moveOffer,
  typeLimit,
  type CategoryBudget,
} from './moveLimit';

const budget = (categoryId: string, limit: number, used: number): CategoryBudget => ({
  categoryId,
  typed: rupiah(limit),
  moved: rupiah(0),
  used: rupiah(used),
});

const food = budget('food', 2_500_000, 2_680_000);
const groceries = budget('groceries', 1_800_000, 1_548_000);
const transport = budget('transport', 1_200_000, 860_000);
const fun = budget('fun', 1_000_000, 420_000);
const four = [food, groceries, transport, fun];

const find = (budgets: readonly CategoryBudget[] | null, categoryId: string) =>
  budgets!.find((one) => one.categoryId === categoryId)!;
const total = (budgets: readonly CategoryBudget[]) => totalUse(budgets.map(categoryUse));
const spend = (budgets: readonly CategoryBudget[], categoryId: string, amount: number) =>
  budgets.map((one) =>
    one.categoryId === categoryId ? { ...one, used: rupiah(one.used.amount / 100 + amount) } : one,
  );

describe('move a limit', () => {
  it('ANG-10: moves exactly Rp 180.000 from "Hiburan"', () => {
    const after = moveLimit(four, 'food', 'fun')!;
    expect(categoryUse(find(after, 'food'))).toMatchObject({
      limit: rupiah(2_680_000),
      percentage: 100,
      left: rupiah(0),
      excess: rupiah(0),
    });
    expect(categoryUse(find(after, 'fun'))).toMatchObject({
      limit: rupiah(820_000),
      percentage: 51,
      left: rupiah(400_000),
    });
    expect(total(after)).toEqual(total(four));
    expect(total(after).limit).toEqual(rupiah(6_500_000));
    expect(after.slice(1, 3)).toEqual([groceries, transport]);
  });

  it('ANG-10: moves the amount one time after two fast taps', () => {
    expect(moveLimit(moveLimit(four, 'food', 'fun')!, 'food', 'fun')).toBeNull();
  });

  it('ANG-10: shows the result of the source "Transportasi"', () => {
    const after = moveLimit(four, 'food', 'transport');
    expect(categoryUse(find(after, 'food'))).toMatchObject({
      limit: rupiah(2_680_000),
      percentage: 100,
    });
    expect(categoryUse(find(after, 'transport'))).toMatchObject({
      limit: rupiah(1_020_000),
      percentage: 84,
      left: rupiah(160_000),
    });
  });

  it('ANG-10: shows the result of the source "Belanja Harian"', () => {
    const after = moveLimit(four, 'food', 'groceries');
    expect(categoryUse(find(after, 'groceries'))).toMatchObject({
      limit: rupiah(1_620_000),
      percentage: 96,
      left: rupiah(72_000),
    });
  });

  it('ANG-10: moves the limit again after a new expense', () => {
    const later = spend(moveLimit(four, 'food', 'fun')!, 'food', 20_000);
    expect(moveOffer(later, 'food')?.amount).toEqual(rupiah(20_000));
    const after = moveLimit(later, 'food', 'fun');
    expect(limitOf(find(after, 'food'))).toEqual(rupiah(2_700_000));
    expect(limitOf(find(after, 'fun'))).toEqual(rupiah(800_000));
  });
});

describe('sources of a move', () => {
  it('ANG-10: offers only the sources with sufficient money and selects the largest', () => {
    const house = budget('house', 300_000, 120_001);
    const offer = moveOffer([house, groceries, transport, food, fun], 'food')!;
    expect(categoryUse(house).left).toEqual(rupiah(179_999));
    expect(offer.amount).toEqual(rupiah(180_000));
    expect(offer.firstSource.categoryId).toBe('fun');
    expect(offer.sources.map((source) => source.categoryId)).toEqual([
      'fun',
      'transport',
      'groceries',
    ]);
    expect(moveLimit([house, food], 'food', 'house')).toBeNull();
  });

  it('ANG-10: accepts a source that is exactly sufficient', () => {
    const after = moveLimit([food, budget('house', 300_000, 120_000)], 'food', 'house');
    expect(categoryUse(find(after, 'house'))).toMatchObject({
      limit: rupiah(120_000),
      percentage: 100,
      left: rupiah(0),
      excess: rupiah(0),
    });
  });

  it('ANG-10: accepts a source without use and gives it a limit of Rp 0', () => {
    const after = moveLimit([food, budget('gifts', 180_000, 0)], 'food', 'gifts')!;
    expect(categoryUse(find(after, 'gifts'))).toMatchObject({
      limit: rupiah(0),
      percentage: 0,
      left: rupiah(0),
      excess: rupiah(0),
    });
    expect(categoryUse(find(spend(after, 'gifts', 10_000), 'gifts'))).toMatchObject({
      excess: rupiah(10_000),
      percentage: null,
    });
  });

  it('ANG-10: gives no offer when no source has sufficient money', () => {
    expect(moveOffer([food, budget('fun', 1_000_000, 900_000)], 'food')).toBeNull();
    expect(moveOffer([food], 'food')).toBeNull();
  });

  it('ANG-10: gives no offer for a category that is not over its limit', () => {
    expect(moveOffer(four, 'fun')).toBeNull();
    expect(moveOffer(four, 'health')).toBeNull();
  });

  it('ANG-10: covers the largest excess first', () => {
    const over = [budget('groceries', 1_800_000, 1_850_000), food, fun];
    expect(budgetsOverLimit(over).map((one) => one.categoryId)).toEqual(['food', 'groceries']);
    const after = moveLimit(over, 'food', 'fun')!;
    expect(budgetsOverLimit(after).map((one) => one.categoryId)).toEqual(['groceries']);
    const offer = moveOffer(after, 'groceries')!;
    expect(offer.amount).toEqual(rupiah(50_000));
    expect(offer.firstSource.categoryId).toBe('fun');
    expect(categoryUse(offer.firstSource).left).toEqual(rupiah(400_000));
  });

  it('ANG-10: does not make a limit below zero from money that came back', () => {
    const refunded = budget('groceries', 100_000, -200_000);
    expect(categoryUse(refunded).left).toEqual(rupiah(300_000));
    expect(moveOffer([food, refunded], 'food')).toBeNull();
  });
});

describe('limit from before a move', () => {
  it('ANG-10: keeps the typed limits for a copy', () => {
    const after = moveLimit(four, 'food', 'fun');
    expect(find(after, 'food').typed).toEqual(rupiah(2_500_000));
    expect(find(after, 'fun').typed).toEqual(rupiah(1_000_000));
  });

  it('ANG-10: uses a limit that the user types after the move', () => {
    const after = moveLimit(four, 'food', 'fun');
    const typed = typeLimit(find(after, 'food'), rupiah(3_000_000));
    expect(limitOf(typed)).toEqual(rupiah(3_000_000));
    expect(typed.typed).toEqual(rupiah(3_000_000));
    expect(limitOf(find(after, 'fun'))).toEqual(rupiah(820_000));
    expect(find(after, 'fun').typed).toEqual(rupiah(1_000_000));
  });
});
