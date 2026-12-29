import type { Sql } from '@/data/database/types';
import type { PlacedLimit, PlacedMove } from '@/domain/budgets/budgetValues';
import { applyMoves, type LimitState, type MoveResult } from '@/domain/budgets/moveState';
import { limitsInPeriod, startOfLimit, type PeriodLimits } from '@/domain/budgets/periodLimits';
import type { StartDayPlan } from '@/domain/budgets/startDayPlan';
import { periodAfter, periodAt, type Period } from '@/domain/period';
import type { LocalDate } from '@/domain/localDate';
import { DomainError } from '@/domain/errors';
import { readLimits, readMoves, readPlan } from './rows';

export interface BudgetState extends MoveResult {
  readonly plan: StartDayPlan;
  readonly limits: readonly PlacedLimit[];
  readonly allMoves: readonly PlacedMove[];
  readonly hidden: ReadonlySet<string>;
  inPeriod(period: Period): PeriodLimits;
  periods(): readonly Period[];
}

export function budgetStateOf(
  plan: StartDayPlan,
  limits: readonly PlacedLimit[],
  allMoves: readonly PlacedMove[],
): BudgetState {
  const inPeriod = (period: Period) => limitsInPeriod(limits, plan, period);
  const periods = () =>
    [...new Set(limits.map(({ values }) => startOfLimit(values, plan)))]
      .sort()
      .map((start) => periodAt(start, plan.changes));
  const hidden = new Set(periods().flatMap((period) => [...inPeriod(period).hidden]));
  const result = applyMoves(limits, allMoves, hidden);
  return { plan, limits, allMoves, hidden, inPeriod, periods, ...result };
}

export async function readBudgetState(sql: Sql): Promise<BudgetState> {
  return budgetStateOf(await readPlan(sql), await readLimits(sql), await readMoves(sql));
}

export function openPeriods({ changes }: StartDayPlan, today: LocalDate) {
  const current = periodAt(today, changes);
  return { current, next: periodAfter(current, changes) };
}

export function openPeriod(plan: StartDayPlan, today: LocalDate, start: LocalDate): Period {
  const { current, next } = openPeriods(plan, today);
  const found = [current, next].find((period) => period.start === start);
  if (!found) throw new DomainError('period_fixed');
  return found;
}

export const knownMoves = ({ allMoves }: BudgetState, limitId: string) =>
  allMoves
    .filter(({ values }) => values.source_id === limitId || values.target_id === limitId)
    .map(({ id }) => id);

export function findShown(state: BudgetState, period: Period, categoryId: string) {
  const shown = state.inPeriod(period).shown.get(categoryId);
  const found = shown && state.states.get(shown.limit.id);
  if (!shown || !found) return null;
  const now: LimitState = shown.isInherited
    ? { ...found, limit: found.typed, moves: [], waiting: null }
    : found;
  return { ...shown, now };
}
