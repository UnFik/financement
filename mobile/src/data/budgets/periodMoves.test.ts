import { saveRecord } from '@/data/records/recordRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createBudgetFixtures, nextStart, type BudgetFixtures } from '@/test/budgetFixtures';
import { listPeriodMoves } from './periodMoves';

describe('moves of a period', () => {
  let budgets: BudgetFixtures;

  const spend = (id: string, whole: number) =>
    saveRecord(budgets.data, budgets.expense({ id, amount: rupiah(whole) }));
  const lines = async (start = parseLocalDate('2026-12-01')) =>
    (await listPeriodMoves(budgets.data, start)).map(
      ({ amount, sourceCategoryId, targetCategoryId }) => [
        amount.amount / 100,
        sourceCategoryId,
        targetCategoryId,
      ],
    );
  const line = (whole: number) => [
    whole,
    budgets.category('entertainment'),
    budgets.category('food'),
  ];

  beforeEach(async () => {
    budgets = await createBudgetFixtures();
    await budgets.addWallet('cash', 10_000_000);
    await budgets.limit('food', 2_500_000);
    await budgets.limit('entertainment', 1_000_000);
    await spend('meals', 2_680_000);
  });

  it('ANG-10: is empty before a move', async () => {
    expect(await lines()).toEqual([]);
  });

  it('ANG-10: lists each move of the period in the order of time', async () => {
    await budgets.move('entertainment', 'food', 180_000);
    budgets.data.setNow('2026-12-22T09:00:00+07:00');
    await spend('snack', 20_000);
    await budgets.move('entertainment', 'food', 20_000);

    expect(await lines()).toEqual([line(180_000), line(20_000)]);
    expect(await lines(nextStart)).toEqual([]);
  });

  it('ANG-10: reads the current period when no period is given', async () => {
    await budgets.move('entertainment', 'food', 180_000);

    expect(await listPeriodMoves(budgets.data)).toHaveLength(1);
  });

  it('ANG-10: leaves out a deleted move', async () => {
    await budgets.move('entertainment', 'food', 180_000);
    await budgets.data.database.write((sql) => sql.run('UPDATE limit_moves SET deleted_at = 1'));

    expect(await lines()).toEqual([]);
  });
});
