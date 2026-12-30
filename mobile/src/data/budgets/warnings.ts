import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { queueItem } from '@/data/sync/outbox';
import type { CategoryLabel, NewWarning } from '@/data/types';
import { tagOf } from '@/domain/budgets/startDayPlan';
import {
  noWarnings,
  warningAfter,
  type Threshold,
  type ThresholdState,
  type WarningCause,
  type WarningState,
} from '@/domain/budgets/budgetWarning';
import { warningLevel } from '@/domain/bills/billLimits';
import type { BudgetLevel, BudgetUse } from '@/domain/budgets/budgetUse';
import { openPeriods, readBudgetState } from './budgetState';
import { limitId, warningId } from './ids';
import { listBudgets } from './periodBudgets';

type Writer = Pick<DataContext, 'now' | 'timeZone'>;

const percentages = { near: 80, reached: 100 } as const;
const thresholds: readonly Threshold[] = ['near', 'reached'];

export interface CurrentBudget {
  readonly category: CategoryLabel;
  readonly limitId: string;
  readonly use: BudgetUse;
  readonly level: BudgetLevel;
  readonly isOnlyBills: boolean;
}

export async function readCurrent(sql: Sql, context: Writer): Promise<CurrentBudget[]> {
  const state = await readBudgetState(sql);
  if (state.limits.length === 0 && !(await sql.first('SELECT 1 AS found FROM bills'))) return [];
  const { current } = openPeriods(state.plan, todayOf(context));
  const budgets = await listBudgets(sql, state, current);
  return budgets.map(({ category, isInherited, limitId: shownId, use, rule }) => ({
    category,
    limitId: isInherited ? limitId(category.id, current.start, tagOf(state.plan)) : shownId,
    use,
    level: warningLevel(rule),
    isOnlyBills: rule.isOnlyBills,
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
  { limitId: limit, level }: CurrentBudget,
  cause: WarningCause,
) {
  const before = await readWarningState(sql, limit);
  const { state, warning } = warningAfter(before, level, cause);
  for (const threshold of thresholds) {
    const after = state[threshold];
    if (before[threshold].status !== 'waiting' || after.status === 'waiting') continue;
    const id = warningId(limit, percentages[threshold]);
    await sql.run(
      `INSERT INTO budget_warnings (id, limit_id, threshold, status, reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        limit,
        percentages[threshold],
        after.status,
        after.status === 'not_sent' ? after.reason : null,
        context.now(),
      ],
    );
    await queueItem(sql, context, { type: 'warning', id });
  }
  return warning && percentages[warning];
}

type CauseOf = (old: BudgetUse | undefined, use: BudgetUse) => WarningCause | null;

export async function warnSince(
  sql: Sql,
  context: Writer,
  before: readonly CurrentBudget[],
  causeOf: CauseOf,
): Promise<NewWarning[]> {
  const warnings: NewWarning[] = [];
  for (const budget of await readCurrent(sql, context)) {
    const { category, use } = budget;
    const previous = before.find((found) => found.category.id === category.id);
    const isNewLimit = previous?.isOnlyBills && !budget.isOnlyBills;
    const old = isNewLimit ? undefined : previous?.use;
    const cause = causeOf(old, use);
    if (!cause) continue;
    const threshold = await saveWarnings(sql, context, budget, cause);
    if (threshold) warnings.push({ category, threshold, use });
  }
  return warnings;
}

export async function withBudgetWarnings<Result>(
  sql: Sql,
  context: Writer,
  cause: WarningCause,
  write: () => Promise<Result>,
): Promise<{ result: Result; warnings: NewWarning[] }> {
  const before = await readCurrent(sql, context);
  const result = await write();
  const warnings = await warnSince(sql, context, before, (old, use) => {
    const isCloser =
      cause === 'record'
        ? use.used.amount > (old?.used.amount ?? 0)
        : !old || use.limit.amount < old.limit.amount;
    return isCloser ? cause : null;
  });
  return { result, warnings };
}
