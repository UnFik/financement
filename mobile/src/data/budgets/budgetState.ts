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
  inPeriod(period: Period): PeriodLimits;
}

export async function readBudgetState(sql: Sql): Promise<BudgetState> {
  const plan = await readPlan(sql);
  const limits = await readLimits(sql);
  const allMoves = await readMoves(sql);
  const inPeriod = (period: Period) => limitsInPeriod(limits, plan, period);
  const starts = new Set(limits.map(({ values }) => startOfLimit(values, plan)));
  const hidden = new Set(
    [...starts].flatMap((start) => [...inPeriod(periodAt(start, plan.changes)).hidden]),
  );
  return { plan, limits, allMoves, inPeriod, ...applyMoves(limits, allMoves, hidden) };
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
