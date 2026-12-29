import { DomainError } from './errors';
import { addDays, daysBetween, daysInMonth, localDate, partsOf, type LocalDate } from './localDate';

export interface Period {
  readonly start: LocalDate;
  readonly end: LocalDate;
}

export interface StartDayChange {
  readonly startDay: number;
  readonly from: LocalDate;
  readonly transitionStart: LocalDate;
}

export type StartDayHistory = readonly StartDayChange[];

export interface StartDayPreview {
  readonly transition: Period;
  readonly next: Period;
  readonly history: StartDayHistory;
}

const FIRST_START_DAY = 1;

export function periodOf(date: LocalDate, startDay: number): Period {
  if (!Number.isInteger(startDay) || startDay < 1 || startDay > 31) {
    throw new DomainError('start_day_invalid');
  }
  const { year, month } = partsOf(date);
  const monthIndex = year * 12 + month - 1;
  const isBeforeStart = date < startIn(monthIndex, startDay);
  const first = isBeforeStart ? monthIndex - 1 : monthIndex;
  return { start: startIn(first, startDay), end: addDays(startIn(first + 1, startDay), -1) };
}

export function nextPeriod(period: Period, startDay: number): Period {
  return periodOf(addDays(period.end, 1), startDay);
}

export function previousPeriod(period: Period, startDay: number): Period {
  return periodOf(addDays(period.start, -1), startDay);
}

export function daysIn({ start, end }: Period): number {
  return daysBetween(start, end) + 1;
}

export function selectedStartDay(history: StartDayHistory): number {
  return history.at(-1)?.startDay ?? FIRST_START_DAY;
}

export function periodAt(date: LocalDate, history: StartDayHistory): Period {
  const started = history.filter(({ from }) => from <= date);
  const following = history[started.length];
  if (following && following.transitionStart <= date) {
    return { start: following.transitionStart, end: addDays(following.from, -1) };
  }
  return periodOf(date, selectedStartDay(started));
}

export function periodAfter(period: Period, history: StartDayHistory): Period {
  return periodAt(addDays(period.end, 1), history);
}

export function periodBefore(period: Period, history: StartDayHistory): Period {
  return periodAt(addDays(period.start, -1), history);
}

export function previewStartDay(
  history: StartDayHistory,
  startDay: number,
  today: LocalDate,
): StartDayPreview | null {
  if (startDay === selectedStartDay(history)) return null;
  const { start } = periodAt(today, history);
  const from = addDays(periodOf(start, startDay).end, 1);
  const kept = history.filter((change) => change.from <= start);
  const isBackToKept = startDay === selectedStartDay(kept);
  const changed = isBackToKept ? kept : [...kept, { startDay, from, transitionStart: start }];
  return {
    transition: periodAt(start, changed),
    next: periodAt(from, changed),
    history: changed,
  };
}

function startIn(monthIndex: number, startDay: number): LocalDate {
  const year = Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;
  return localDate(year, month, Math.min(startDay, daysInMonth(year, month)));
}
