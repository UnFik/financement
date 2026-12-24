import { DomainError } from './errors';
import { addDays, daysInMonth, localDate, partsOf, type LocalDate } from './localDate';

export interface Period {
  readonly start: LocalDate;
  readonly end: LocalDate;
}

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

function startIn(monthIndex: number, startDay: number): LocalDate {
  const year = Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;
  return localDate(year, month, Math.min(startDay, daysInMonth(year, month)));
}
