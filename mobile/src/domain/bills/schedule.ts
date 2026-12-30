import { daysInMonth, localDate, partsOf, type LocalDate } from '@/domain/localDate';
import type { BillKind, MonthKey, ScheduleRule } from './billValues';

const MONTHS = 12;

const indexOf = (key: MonthKey) => {
  const [year, month] = key.split('-').map(Number) as [number, number];
  return year * MONTHS + month - 1;
};

const keyAt = (index: number): MonthKey => {
  const month = String((index % MONTHS) + 1).padStart(2, '0');
  return `${Math.floor(index / MONTHS)}-${month}` as MonthKey;
};

export const monthOf = (date: LocalDate): MonthKey => date.slice(0, 7) as MonthKey;

export const addMonths = (key: MonthKey, months: number): MonthKey => keyAt(indexOf(key) + months);

export const monthsBetween = (start: MonthKey, end: MonthKey) => indexOf(end) - indexOf(start);

export function dayInMonth(key: MonthKey, day: number): LocalDate {
  const index = indexOf(key);
  const year = Math.floor(index / MONTHS);
  const month = (index % MONTHS) + 1;
  return localDate(year, month, Math.min(day, daysInMonth(year, month)));
}

export function dateOfKey({ from, first, day }: ScheduleRule, key: MonthKey): LocalDate {
  return dayInMonth(addMonths(key, monthsBetween(from, first)), day);
}

export function termAt<Term extends ScheduleRule>(terms: readonly Term[], key: MonthKey): Term {
  return terms.findLast(({ from }) => from <= key) ?? terms[0]!;
}

export interface NewSchedule {
  readonly kind: BillKind;
  readonly day: number;
  readonly month?: number;
}

export function firstSchedule({ kind, day, month }: NewSchedule, today: LocalDate): ScheduleRule {
  const { year, month: thisMonth } = partsOf(today);
  const wanted = keyAt(year * MONTHS + (month ?? thisMonth) - 1);
  const step = kind === 'yearly' ? MONTHS : 1;
  const isPassed = kind !== 'once' && dayInMonth(wanted, day) < today;
  const key = isPassed ? addMonths(wanted, step) : wanted;
  return { from: key, first: key, day };
}

export function onceSchedule(date: LocalDate): ScheduleRule {
  return { from: monthOf(date), first: monthOf(date), day: partsOf(date).day };
}
