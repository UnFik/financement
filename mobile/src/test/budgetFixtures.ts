import { copyLimits, deleteLimit, getCopyOffer, saveLimit } from '@/data/budgets/limits';
import { saveMove } from '@/data/budgets/moves';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import type { BuiltInCategoryKey } from '@/data/types';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from './createTestData';
import type { Driver } from '@/data/database/types';

export const currentStart = parseLocalDate('2026-12-01');
export const nextStart = parseLocalDate('2027-01-01');
export const pastStart = parseLocalDate('2026-11-01');

export async function createBudgetFixtures(driver?: Driver) {
  const data: TestData = await createTestData(undefined, driver);
  const records = await createRecordFixtures(data);
  const { category } = records;
  const read = (start = currentStart) => getPeriodBudgets(data, start);

  return {
    ...records,
    data,
    read,
    limit: (key: BuiltInCategoryKey, whole: number, start = currentStart) =>
      saveLimit(data, { categoryId: category(key), periodStart: start, amount: rupiah(whole) }),
    remove: (key: BuiltInCategoryKey, start = currentStart) =>
      deleteLimit(data, { categoryId: category(key), periodStart: start }),
    move: (from: BuiltInCategoryKey, to: BuiltInCategoryKey, whole: number) =>
      saveMove(data, {
        sourceCategoryId: category(from),
        targetCategoryId: category(to),
        amount: rupiah(whole),
      }).then(({ isMoved }) => isMoved),
    offer: (start = currentStart) => getCopyOffer(data, start),
    copy: (start = currentStart) => copyLimits(data, start),
    card: async (key: BuiltInCategoryKey, start = currentStart) => {
      const found = (await read(start)).budgets.find((it) => it.category.id === category(key));
      if (!found) return null;
      const { limit, used, left, excess, percentage } = found.use;
      return {
        limit: limit.amount / 100,
        used: used.amount / 100,
        left: left.amount / 100,
        excess: excess.amount / 100,
        percentage,
      };
    },
    rows: <Row = Record<string, unknown>>(sql: string) => data.database.all<Row>(sql),
  };
}

export type BudgetFixtures = Awaited<ReturnType<typeof createBudgetFixtures>>;
