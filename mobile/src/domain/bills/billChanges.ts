import type { DueValues, MonthKey } from './billValues';

export interface DueRef {
  readonly bill_id: string;
  readonly due_key: MonthKey;
}

export const startChange = (
  previous: DueValues | undefined,
  ref: DueRef,
  now: number,
): DueValues => ({
  ...(previous ?? { ...ref, is_skipped: false, created_at: now }),
  updated_at: now,
});

export function skipDue(previous: DueValues | undefined, ref: DueRef, now: number): DueValues {
  if (previous?.is_skipped) return previous;
  return { ...startChange(previous, ref, now), is_skipped: true };
}

export function takeSkipBack(previous: DueValues, now: number): DueValues {
  if (!previous.is_skipped) return previous;
  return { ...previous, is_skipped: false, updated_at: now };
}
