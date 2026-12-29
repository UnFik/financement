import { archiveCategory } from '@/data/categories/categoryRepository';
import { saveAdjustment } from '@/data/records/adjustment';
import { changeRecord, saveRecord } from '@/data/records/recordRepository';
import { deleteRecord, restoreRecord } from '@/data/records/trash';
import type { BuiltInCategoryKey, ExpenseInput } from '@/data/types';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  createBudgetFixtures,
  currentStart,
  pastStart,
  type BudgetFixtures,
} from '@/test/budgetFixtures';
import { getPeriodBudgets, listBudgetRecords } from './periodBudgets';

describe('budgets of a period', () => {
  let budgets: BudgetFixtures;

  const oneCategory = (
    id: string,
    whole: number,
    key: BuiltInCategoryKey,
    values: Partial<ExpenseInput> = {},
  ) =>
    budgets.expense({
      id,
      amount: rupiah(whole),
      categoryId: budgets.category(key),
      ...values,
    } as Partial<ExpenseInput>);
  const spend = (...args: Parameters<typeof oneCategory>) =>
    saveRecord(budgets.data, oneCategory(...args));
  const split = (first: number, second: number) =>
    budgets.expense({
      id: 'split',
      amount: rupiah(first + second),
      parts: [
        { categoryId: budgets.category('food'), amount: rupiah(first) },
        { categoryId: budgets.category('house'), amount: rupiah(second) },
      ],
    });
  const totals = async () => {
    const { limit, used, left, excess, percentage } = (await budgets.read()).total;
    return {
      limit: limit.amount / 100,
      used: used.amount / 100,
      left: left.amount / 100,
      excess: excess.amount / 100,
      percentage,
    };
  };
  const rowsOf = async (key: BuiltInCategoryKey, start = currentStart) =>
    (await listBudgetRecords(budgets.data, budgets.category(key), start)).records.map(
      ({ shownAmount }) => shownAmount.amount / 100,
    );
  const sumMatches = async (start = currentStart) => {
    for (const { category, use } of (await budgets.read(start)).budgets) {
      const { records, refunds } = await listBudgetRecords(budgets.data, category.id, start);
      const rows = [...records, ...refunds];
      const sum = rows.reduce((total, { shownAmount }) => total - shownAmount.amount, 0);
      expect(sum).toBe(use.used.amount);
    }
  };

  beforeEach(async () => {
    budgets = await createBudgetFixtures();
    await budgets.addWallet('cash', 10_000_000);
  });

  it('ANG-1: uses only the expenses of the category', async () => {
    await budgets.limit('food', 1_000_000);
    await spend('meal', 250_000, 'food');
    await spend('ride', 40_000, 'transport');
    await saveRecord(budgets.data, budgets.income({ amount: rupiah(5_000_000) }));

    expect(await budgets.card('food')).toMatchObject({ percentage: 25, left: 750_000 });
    await sumMatches();
  });

  it('ANG-5: does not count the payment of a credit card', async () => {
    await budgets.addWallet('card', 0, { type: 'credit_card' });
    await budgets.addWallet('bank', 1_000_000);
    await budgets.limit('shopping', 1_800_000);
    await spend('market', 300_000, 'shopping', { walletId: 'card' });
    await saveRecord(
      budgets.data,
      budgets.transfer({ amount: rupiah(300_000), destinationWalletId: 'card' }),
    );

    expect(await budgets.card('shopping')).toMatchObject({ used: 300_000, left: 1_500_000 });
    expect(await rowsOf('shopping')).toEqual([-300_000]);
  });

  it('leaves out an expense in the trash and counts it again after the restore', async () => {
    await budgets.limit('food', 1_000_000);
    await spend('meal', 250_000, 'food');

    await deleteRecord(budgets.data, 'meal');
    expect(await budgets.card('food')).toMatchObject({ percentage: 0, left: 1_000_000 });
    expect(await rowsOf('food')).toEqual([]);

    await restoreRecord(budgets.data, 'meal');
    expect(await budgets.card('food')).toMatchObject({ percentage: 25, left: 750_000 });
  });

  it('ANG-1: shows the four cards and the summary, without a category without limit', async () => {
    await budgets.limit('food', 2_500_000);
    await budgets.limit('shopping', 1_800_000);
    await budgets.limit('transport', 1_200_000);
    await budgets.limit('entertainment', 1_000_000);
    await spend('a', 2_680_000, 'food');
    await spend('b', 1_548_000, 'shopping');
    await spend('c', 860_000, 'transport');
    await spend('d', 420_000, 'entertainment');
    await spend('e', 200_000, 'health');

    const { budgets: cards } = await budgets.read();

    expect(cards.map(({ use }) => use.percentage).sort()).toEqual([107, 42, 72, 86]);
    expect(await totals()).toMatchObject({ limit: 6_500_000, left: 992_000, percentage: 85 });
    expect(await budgets.card('health')).toBeNull();
    await sumMatches();
  });

  it('ANG-4: saves an expense over the limit and shows the excess', async () => {
    await budgets.limit('food', 2_500_000);
    await budgets.limit('entertainment', 500_000);
    await spend('a', 2_480_000, 'food');
    await spend('b', 450_000, 'entertainment');

    await spend('c', 200_000, 'food');
    await spend('d', 50_000, 'entertainment');

    expect(await budgets.card('food')).toMatchObject({ percentage: 107, excess: 180_000 });
    expect(await budgets.card('entertainment')).toMatchObject({
      percentage: 100,
      left: 0,
      excess: 0,
    });
  });

  it('shows the excess of the total', async () => {
    await budgets.limit('food', 500_000);
    await budgets.limit('entertainment', 100_000);
    await spend('a', 700_000, 'food');
    await spend('b', 50_000, 'entertainment');

    expect(await totals()).toMatchObject({ excess: 150_000, percentage: 125, left: 0 });
  });

  it('CAT-4: counts the fee of a transfer in the fee category only', async () => {
    await budgets.addWallet('bank', 1_000_000);
    await budgets.limit('fee', 50_000);
    await budgets.limit('food', 1_000_000);
    await spend('meal', 250_000, 'food');

    await saveRecord(
      budgets.data,
      budgets.transfer({ amount: rupiah(500_000), fee: rupiah(2_500) }),
    );

    expect(await budgets.card('fee')).toMatchObject({ percentage: 5, left: 47_500 });
    expect(await budgets.card('food')).toMatchObject({ percentage: 25 });
    expect(await rowsOf('fee')).toEqual([-2_500]);
    await sumMatches();
  });

  it('does not count a correction of a balance', async () => {
    await budgets.limit('food', 1_000_000);
    await spend('meal', 250_000, 'food');
    const before = await totals();

    await saveAdjustment(budgets.data, {
      id: 'correction',
      walletId: 'cash',
      shownRealBalance: rupiah(9_000_000),
    });

    expect(await totals()).toEqual(before);
    expect(await rowsOf('food')).toEqual([-250_000]);
  });

  it('R-4.1: adds each part of a split expense to its category', async () => {
    await budgets.limit('food', 1_000_000);
    await budgets.limit('house', 300_000);

    await saveRecord(budgets.data, split(70_000, 30_000));

    expect(await budgets.card('food')).toMatchObject({ percentage: 7, left: 930_000 });
    expect(await budgets.card('house')).toMatchObject({ percentage: 10, left: 270_000 });
    expect(await budgets.balanceOf('cash')).toEqual(rupiah(9_900_000));
    expect(await rowsOf('house')).toEqual([-30_000]);
    await sumMatches();

    await changeRecord(budgets.data, split(60_000, 40_000));

    expect(await budgets.card('food')).toMatchObject({ percentage: 6 });
    expect(await budgets.card('house')).toMatchObject({ percentage: 13, left: 260_000 });
  });

  it('R-4.1: counts only the part with a limit in the summary', async () => {
    await budgets.limit('food', 1_000_000);

    await saveRecord(budgets.data, split(70_000, 30_000));

    expect(await totals()).toMatchObject({ used: 70_000 });
  });

  it('ANG-6: moves an expense to another category', async () => {
    await budgets.limit('food', 1_000_000);
    await budgets.limit('entertainment', 500_000);
    await spend('a', 200_000, 'food');
    await spend('moved', 50_000, 'food');
    await spend('b', 100_000, 'entertainment');

    await changeRecord(budgets.data, oneCategory('moved', 50_000, 'entertainment'));

    expect(await budgets.card('food')).toMatchObject({ percentage: 20, left: 800_000 });
    expect(await budgets.card('entertainment')).toMatchObject({ percentage: 30, left: 350_000 });
    await sumMatches();
  });

  it('ANG-6: moves an expense to a date in another period', async () => {
    budgets.data.setNow('2026-11-15T09:00:00+07:00');
    await budgets.limit('food', 1_000_000, pastStart);
    budgets.data.setNow('2026-12-21T09:00:00+07:00');
    await budgets.limit('food', 1_000_000);
    const date = (day: string) => ({ date: parseLocalDate(day), movesOpeningBalance: true });
    await spend('a', 400_000, 'food', date('2026-11-10'));
    await spend('b', 200_000, 'food', date('2026-12-02'));
    await spend('moved', 50_000, 'food', date('2026-12-02'));

    await changeRecord(budgets.data, oneCategory('moved', 50_000, 'food', date('2026-11-30')));

    expect(await budgets.card('food', pastStart)).toMatchObject({ percentage: 45, left: 550_000 });
    expect(await budgets.card('food')).toMatchObject({ percentage: 20, left: 800_000 });
    await sumMatches(pastStart);
  });

  it('CAT-7: keeps the use and the rows of an archived category', async () => {
    await budgets.limit('entertainment', 1_000_000);
    await spend('film', 420_000, 'entertainment');

    await archiveCategory(budgets.data, budgets.category('entertainment'));

    const { budgets: cards } = await getPeriodBudgets(budgets.data);
    expect(cards[0]).toMatchObject({ category: { isArchived: true } });
    expect(await rowsOf('entertainment')).toEqual([-420_000]);
    await sumMatches();
  });
});
