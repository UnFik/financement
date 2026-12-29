import { todayOf, type DataContext } from '@/data/context';
import type { LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import { periodAt } from '@/domain/period';
import { openPeriods, readBudgetState } from './budgetState';

export interface PeriodMove {
  readonly id: string;
  readonly amount: Money;
  readonly sourceCategoryId: string;
  readonly targetCategoryId: string;
}

export function listPeriodMoves(
  context: DataContext,
  periodStart?: LocalDate,
): Promise<PeriodMove[]> {
  return context.database.write(async (sql) => {
    const state = await readBudgetState(sql);
    const period = periodStart
      ? periodAt(periodStart, state.plan.changes)
      : openPeriods(state.plan, todayOf(context)).current;
    const categories = new Map(
      state.inPeriod(period).own.map(({ id, values }) => [id, values.category_id]),
    );
    const counted = new Set(state.counted);
    return state.allMoves.flatMap(({ id, values }): PeriodMove[] => {
      const source = categories.get(values.source_id);
      const target = categories.get(values.target_id);
      if (!counted.has(id) || !source || !target) return [];
      return [
        { id, amount: money(values.amount), sourceCategoryId: source, targetCategoryId: target },
      ];
    });
  });
}
