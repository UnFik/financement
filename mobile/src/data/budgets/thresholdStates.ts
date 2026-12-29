import { todayOf, type DataContext } from '@/data/context';
import { noWarnings, type Threshold, type ThresholdState } from '@/domain/budgets/budgetWarning';
import { tagOf } from '@/domain/budgets/startDayPlan';
import { localDateAt, type LocalDate } from '@/domain/localDate';
import { periodAt } from '@/domain/period';
import { findShown, openPeriods, readBudgetState } from './budgetState';
import { limitId } from './ids';

export type ShownThreshold = ThresholdState & { readonly on: LocalDate | null };

export type ShownThresholds = Readonly<Record<Threshold, ShownThreshold>>;

const percentages = { near: 80, reached: 100 } as const;

export function getThresholdStates(
  context: DataContext,
  categoryId: string,
  periodStart?: LocalDate,
): Promise<ShownThresholds | null> {
  return context.database.write(async (sql) => {
    const state = await readBudgetState(sql);
    const period = periodStart
      ? periodAt(periodStart, state.plan.changes)
      : openPeriods(state.plan, todayOf(context)).current;
    const found = findShown(state, period, categoryId);
    if (!found || found.now.isDeleted) return null;
    const id = found.isInherited
      ? limitId(categoryId, period.start, tagOf(state.plan))
      : found.limit.id;
    const rows = await sql.all<{
      threshold: number;
      status: string;
      reason: string | null;
      created_at: number;
    }>('SELECT threshold, status, reason, created_at FROM budget_warnings WHERE limit_id = ?', [
      id,
    ]);
    const stateOf = (threshold: Threshold): ShownThreshold => {
      const row = rows.find((it) => it.threshold === percentages[threshold]);
      if (!row) return { ...noWarnings[threshold], on: null };
      return {
        ...({ status: row.status, reason: row.reason ?? undefined } as ThresholdState),
        on: localDateAt(row.created_at, context.timeZone()),
      };
    };
    return { near: stateOf('near'), reached: stateOf('reached') };
  });
}
