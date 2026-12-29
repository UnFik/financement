import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { tagOf } from '@/domain/budgets/startDayPlan';
import {
  noWarnings,
  warningAfter,
  type Threshold,
  type ThresholdState,
  type WarningCause,
  type WarningState,
} from '@/domain/budgets/budgetWarning';
import type { BudgetUse } from '@/domain/budgets/budgetUse';
import { openPeriods, readBudgetState } from './budgetState';
import { limitId, warningId } from './ids';
import { listBudgets } from './periodBudgets';

type Writer = Pick<DataContext, 'now' | 'timeZone'>;

const percentages = { near: 80, reached: 100 } as const;
const thresholds: readonly Threshold[] = ['near', 'reached'];

interface CurrentBudget {
  readonly categoryId: string;
  readonly limitId: string;
  readonly use: BudgetUse;
}

async function readCurrent(sql: Sql, context: Writer): Promise<CurrentBudget[]> {
  const state = await readBudgetState(sql);
  if (state.limits.length === 0) return [];
  const { current } = openPeriods(state.plan, todayOf(context));
  const budgets = await listBudgets(sql, state, current);
  return budgets.map(({ category, isInherited, limitId: shownId, use }) => ({
    categoryId: category.id,
    limitId: isInherited ? limitId(category.id, current.start, tagOf(state.plan)) : shownId,
    use,
  }));
}

async function readWarningState(sql: Sql, limit: string): Promise<WarningState> {
  const rows = await sql.all<{ threshold: number; status: string; reason: string | null }>(
    'SELECT threshold, status, reason FROM budget_warnings WHERE limit_id = ?',
    [limit],
  );
  const stateOf = (threshold: Threshold) => {
    const row = rows.find((found) => found.threshold === percentages[threshold]);
    if (!row) return noWarnings[threshold];
    return { status: row.status, reason: row.reason ?? undefined } as ThresholdState;
  };
  return { near: stateOf('near'), reached: stateOf('reached') };
}

async function saveWarnings(
  sql: Sql,
  context: Writer,
  { limitId: limit, use }: CurrentBudget,
  cause: WarningCause,
) {
  const before = await readWarningState(sql, limit);
  const { state } = warningAfter(before, use.level, cause);
  for (const threshold of thresholds) {
    const after = state[threshold];
    if (before[threshold].status !== 'waiting' || after.status === 'waiting') continue;
    await sql.run(
      `INSERT INTO budget_warnings (id, limit_id, threshold, status, reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        warningId(limit, percentages[threshold]),
        limit,
        percentages[threshold],
        after.status,
        after.status === 'not_sent' ? after.reason : null,
        context.now(),
      ],
    );
  }
}

export async function withBudgetWarnings<Result>(
  sql: Sql,
  context: Writer,
  cause: WarningCause,
  write: () => Promise<Result>,
): Promise<Result> {
  const before = await readCurrent(sql, context);
  const result = await write();
  for (const budget of await readCurrent(sql, context)) {
    const old = before.find(({ categoryId }) => categoryId === budget.categoryId)?.use;
    const isCloser =
      cause === 'record'
        ? budget.use.used.amount > (old?.used.amount ?? 0)
        : !old || budget.use.limit.amount < old.limit.amount;
    if (isCloser) await saveWarnings(sql, context, budget, cause);
  }
  return result;
}
