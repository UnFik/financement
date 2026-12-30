import type { LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import type { MonthKey, ScheduleRule } from './billValues';
import { addMonths, dateOfKey, monthOf, termAt } from './schedule';

export type RoutineType = 'income' | 'transfer';

export interface RoutineTerm extends ScheduleRule {
  readonly name: string;
  readonly amount: number;
  readonly category_id: string | null;
  readonly wallet_id: string;
  readonly to_wallet_id: string | null;
}

export interface RoutineValues {
  readonly type: RoutineType;
  readonly terms: readonly RoutineTerm[];
  readonly time_zone: string;
  readonly stopped_on: LocalDate | null;
  readonly created_at: number;
  readonly updated_at: number;
}

export interface RoutinePeriodValues {
  readonly routine_id: string;
  readonly period_key: MonthKey;
  readonly is_skipped: boolean;
  readonly created_at: number;
  readonly updated_at: number;
}

export interface RoutineData {
  readonly id: string;
  readonly values: RoutineValues;
  readonly periods: readonly RoutinePeriodValues[];
  readonly recordedKeys: readonly MonthKey[];
}

export interface RoutinePeriod {
  readonly routineId: string;
  readonly key: MonthKey;
  readonly date: LocalDate;
  readonly name: string;
  readonly amount: Money;
  readonly categoryId: string | null;
  readonly walletId: string;
  readonly toWalletId: string | null;
}

function periodsUntil({ id, values }: RoutineData, today: LocalDate): readonly RoutinePeriod[] {
  const { terms, stopped_on } = values;
  const last = stopped_on !== null && stopped_on < today ? stopped_on : today;
  const periods: RoutinePeriod[] = [];
  let key = terms[0]!.from;
  while (dateOfKey(termAt(terms, key), key) <= last) {
    const term = termAt(terms, key);
    periods.push({
      routineId: id,
      key,
      date: dateOfKey(term, key),
      name: term.name,
      amount: money(term.amount),
      categoryId: term.category_id,
      walletId: term.wallet_id,
      toWalletId: term.to_wallet_id,
    });
    key = addMonths(key, 1);
  }
  return periods;
}

const skippedKeys = ({ periods }: RoutineData) =>
  new Set(periods.filter(({ is_skipped }) => is_skipped).map(({ period_key }) => period_key));

export function waitingPeriods(routine: RoutineData, today: LocalDate): readonly RoutinePeriod[] {
  const skipped = skippedKeys(routine);
  const recorded = new Set(routine.recordedKeys);
  return periodsUntil(routine, today).filter(({ key }) => !recorded.has(key) && !skipped.has(key));
}

export function skippedPeriods(routine: RoutineData, today: LocalDate): readonly RoutinePeriod[] {
  const skipped = skippedKeys(routine);
  const recorded = new Set(routine.recordedKeys);
  return periodsUntil(routine, today).filter(({ key }) => !recorded.has(key) && skipped.has(key));
}

function firstKeyAfter({ terms }: RoutineValues, today: LocalDate): MonthKey {
  const [first] = terms;
  let key = first!.from > monthOf(today) ? first!.from : monthOf(today);
  while (dateOfKey(termAt(terms, key), key) <= today) key = addMonths(key, 1);
  return key;
}

export function nextRoutineDate(values: RoutineValues, today: LocalDate): LocalDate | null {
  const key = firstKeyAfter(values, today);
  const date = dateOfKey(termAt(values.terms, key), key);
  return values.stopped_on !== null && date > values.stopped_on ? null : date;
}

export function changeRoutine(
  values: RoutineValues,
  term: Omit<RoutineTerm, 'from' | 'first'>,
  today: LocalDate,
  now: number,
): RoutineValues {
  const from = firstKeyAfter(values, today);
  return {
    ...values,
    terms: [...values.terms.filter((kept) => kept.from < from), { ...term, from, first: from }],
    updated_at: now,
  };
}

export function skipPeriod(
  previous: RoutinePeriodValues | undefined,
  ref: Pick<RoutinePeriodValues, 'routine_id' | 'period_key'>,
  now: number,
): RoutinePeriodValues {
  if (previous?.is_skipped) return previous;
  return { ...(previous ?? { ...ref, created_at: now }), is_skipped: true, updated_at: now };
}

export function takePeriodSkipBack(
  previous: RoutinePeriodValues,
  now: number,
): RoutinePeriodValues {
  if (!previous.is_skipped) return previous;
  return { ...previous, is_skipped: false, updated_at: now };
}
