import type { LocalDate } from '@/domain/localDate';
import { periodAfter, periodAt, previewStartDay, type StartDayHistory } from '@/domain/period';

export interface PlanStep {
  readonly tag: string;
  readonly start_day: number;
  readonly next_from: LocalDate;
  readonly next_to: LocalDate;
  readonly split?: { readonly first: LocalDate; readonly second: LocalDate };
}

export interface StartDayPlan {
  readonly changes: StartDayHistory;
  readonly steps: readonly PlanStep[];
}

export const emptyPlan: StartDayPlan = { changes: [], steps: [] };

export const tagOf = ({ steps }: StartDayPlan) => steps.at(-1)?.tag ?? '';

export function changeStartDay(
  plan: StartDayPlan,
  startDay: number,
  today: LocalDate,
  toTag: (text: string) => string,
): StartDayPlan | null {
  const preview = previewStartDay(plan.changes, startDay, today);
  if (!preview) return null;
  const before = periodAt(today, plan.changes);
  const after = periodAt(today, preview.history);
  const step = {
    start_day: startDay,
    next_from: periodAfter(before, plan.changes).start,
    next_to: periodAfter(after, preview.history).start,
    ...(after.start === before.start
      ? {}
      : { split: { first: before.start, second: after.start } }),
  };
  const tag = toTag(JSON.stringify([tagOf(plan), step]));
  return { changes: preview.history, steps: [...plan.steps, { tag, ...step }] };
}
