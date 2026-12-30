import { monthOf, termAt } from '@/domain/bills/schedule';
import {
  nextRoutineDate,
  waitingPeriods,
  type RoutineData,
  type RoutinePeriod,
  type RoutineType,
} from '@/domain/bills/routines';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import { formatDay } from '@/i18n';

export interface WaitingRow {
  readonly type: RoutineType;
  readonly period: RoutinePeriod;
}

export interface UpcomingRow {
  readonly id: string;
  readonly name: string;
  readonly amount: Money;
  readonly date: LocalDate;
}

export const dayText = (date: LocalDate, today: LocalDate) =>
  formatDay(partsOf(date), partsOf(today), 'dayMonth');

export const typeLooks = {
  income: { icon: 'income', tone: 'mint' },
  transfer: { icon: 'transfer', tone: 'lilac' },
} as const;

export const currentTerm = ({ values }: RoutineData) => values.terms.at(-1)!;

export function waitingRows(routines: readonly RoutineData[], today: LocalDate): WaitingRow[] {
  return routines
    .flatMap((routine) =>
      waitingPeriods(routine, today).map((period) => ({ type: routine.values.type, period })),
    )
    .sort(
      (first, second) =>
        first.period.date.localeCompare(second.period.date) ||
        first.period.name.localeCompare(second.period.name),
    );
}

export function upcomingRows(routines: readonly RoutineData[], today: LocalDate): UpcomingRow[] {
  return routines
    .flatMap(({ id, values }) => {
      const date = nextRoutineDate(values, today);
      if (date === null) return [];
      const { name, amount } = termAt(values.terms, monthOf(date));
      return [{ id, name, amount: money(amount), date }];
    })
    .sort(
      (first, second) =>
        first.date.localeCompare(second.date) || first.name.localeCompare(second.name),
    );
}

export const stoppedRoutines = (routines: readonly RoutineData[]) =>
  routines
    .filter(({ values }) => values.stopped_on !== null)
    .sort((first, second) => currentTerm(first).name.localeCompare(currentTerm(second).name));
