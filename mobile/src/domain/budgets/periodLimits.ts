import type { LocalDate } from '@/domain/localDate';
import { periodAfter, periodAt, type Period } from '@/domain/period';
import type { LimitValues, PlacedLimit } from './budgetValues';
import type { StartDayPlan } from './startDayPlan';

export interface ShownLimit {
  readonly limit: PlacedLimit;
  readonly isInherited: boolean;
}

export interface PeriodLimits {
  readonly shown: ReadonlyMap<string, ShownLimit>;
  readonly own: readonly PlacedLimit[];
  readonly hidden: ReadonlySet<string>;
  readonly duplicates: readonly string[];
}

export function startOfLimit(
  { period_start: start, made_in: madeIn, tag }: LimitValues,
  { changes, steps }: StartDayPlan,
): LocalDate {
  const found = steps.findIndex((step) => step.tag === tag);
  if (tag !== '' && found < 0) {
    const isPrepared = start > madeIn;
    return isPrepared
      ? periodAfter(periodAt(madeIn as LocalDate, changes), changes).start
      : periodAt(start as LocalDate, changes).start;
  }
  const date = steps
    .slice(found + 1)
    .reduce((day, step) => (day === step.next_from ? step.next_to : day), start as LocalDate);
  return periodAt(date, changes).start;
}

const orderOf = ({ firstPlace }: PlacedLimit) => firstPlace ?? Number.MAX_SAFE_INTEGER;

const byChoice = (first: PlacedLimit, second: PlacedLimit) =>
  Number(first.values.deleted_at !== null) - Number(second.values.deleted_at !== null) ||
  orderOf(first) - orderOf(second) ||
  first.values.created_at - second.values.created_at ||
  (first.id < second.id ? -1 : 1);

export function limitsInPeriod(
  limits: readonly PlacedLimit[],
  plan: StartDayPlan,
  period: Period,
): PeriodLimits {
  const own = limits
    .filter(({ values }) => startOfLimit(values, plan) === period.start)
    .sort(byChoice);
  const shown = new Map<string, ShownLimit>();
  const hidden = new Set<string>();
  const duplicates = new Set<string>();
  for (const limit of own) {
    const { category_id: categoryId, amount, deleted_at: deletedAt } = limit.values;
    const first = shown.get(categoryId);
    if (!first) {
      shown.set(categoryId, { limit, isInherited: false });
      continue;
    }
    hidden.add(limit.id);
    if (deletedAt === null && first.limit.values.amount !== amount) duplicates.add(categoryId);
  }
  const split = plan.steps.findLast(
    (step) => step.split && periodAt(step.split.second, plan.changes).start === period.start,
  )?.split;
  if (split) {
    const first = periodAt(split.first, plan.changes);
    if (first.start < period.start) {
      for (const [categoryId, { limit }] of limitsInPeriod(limits, plan, first).shown) {
        if (!shown.has(categoryId)) shown.set(categoryId, { limit, isInherited: true });
      }
    }
  }
  return { shown, own, hidden, duplicates: [...duplicates] };
}
