import { readCategoryRow } from '@/data/categories/categoryRows';
import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { readWallet } from '@/data/wallets/walletRows';
import type { MonthKey } from '@/domain/bills/billValues';
import {
  changeRoutine,
  skippedPeriods,
  skipPeriod,
  takePeriodSkipBack,
  waitingPeriods,
  type RoutineData,
  type RoutineTerm,
  type RoutineType,
} from '@/domain/bills/routines';
import { firstSchedule, termAt } from '@/domain/bills/schedule';
import { DomainError } from '@/domain/errors';
import type { Money } from '@/domain/money';
import { amountProblem } from '@/domain/records/entryAmount';
import { throwProblems } from '@/domain/records/inputError';
import { cleanName, nameProblem } from '@/domain/records/names';
import { readRoutine, readRoutines, savePeriodRow, saveRoutineRow } from './routineRows';

interface RoutineFields {
  readonly name: string;
  readonly amount: Money;
  readonly day: number;
  readonly categoryId: string | null;
  readonly walletId: string | null;
  readonly toWalletId: string | null;
}

export interface NewRoutine extends RoutineFields {
  readonly id: string;
  readonly type: RoutineType;
}

export interface RoutineChange extends RoutineFields {
  readonly routineId: string;
}

export interface RoutinePeriodRef {
  readonly routineId: string;
  readonly key: MonthKey;
}

function toTerm(type: RoutineType, input: RoutineFields): Omit<RoutineTerm, 'from' | 'first'> {
  const { name, amount, day, categoryId, walletId, toWalletId } = input;
  const isTransfer = type === 'transfer';
  throwProblems({
    name: nameProblem(name),
    amount: amountProblem(amount),
    wallet: walletId === null ? 'missing' : undefined,
    category: !isTransfer && categoryId === null ? 'missing' : undefined,
    destinationWallet: !isTransfer
      ? undefined
      : toWalletId === null
        ? 'missing'
        : toWalletId === walletId
          ? 'same_wallet'
          : undefined,
  });
  if (!Number.isInteger(day) || day < 1 || day > 31) throw new DomainError('input_invalid');
  if (walletId === null) throw new DomainError('wallet_not_found');
  return {
    day,
    name: cleanName(name),
    amount: amount.amount,
    category_id: isTransfer ? null : categoryId,
    wallet_id: walletId,
    to_wallet_id: isTransfer ? toWalletId : null,
  };
}

async function checkTargets(
  sql: Sql,
  term: Omit<RoutineTerm, 'from' | 'first'>,
  before?: RoutineTerm,
) {
  const kept = before ? [before.wallet_id, before.to_wallet_id] : [];
  for (const id of [term.wallet_id, term.to_wallet_id]) {
    if (id === null) continue;
    const { isArchived } = await readWallet(sql, id);
    if (isArchived && !kept.includes(id)) throw new DomainError('wallet_archived');
  }
  const { category_id: categoryId } = term;
  if (categoryId === null) return;
  const category = await readCategoryRow(sql, categoryId);
  if (category.type !== 'income') throw new DomainError('category_not_found');
  if (category.archived_at !== null && before?.category_id !== categoryId) {
    throw new DomainError('category_archived');
  }
}

export function listRoutines(context: DataContext): Promise<RoutineData[]> {
  return context.database.write((sql) => readRoutines(sql, todayOf(context)));
}

export function saveRoutine(context: DataContext, input: NewRoutine): Promise<void> {
  const term = toTerm(input.type, input);
  return context.database.write(async (sql) => {
    const today = todayOf(context);
    if ((await readRoutines(sql, today, input.id)).length > 0) return;
    await checkTargets(sql, term);
    const schedule = firstSchedule({ kind: 'monthly', day: term.day }, today);
    const now = context.now();
    await saveRoutineRow(sql, context, input.id, null, {
      type: input.type,
      terms: [{ ...schedule, ...term }],
      time_zone: context.timeZone(),
      stopped_on: null,
      created_at: now,
      updated_at: now,
    });
  });
}

export function changeRoutineSchedule(context: DataContext, input: RoutineChange): Promise<void> {
  return context.database.write(async (sql) => {
    const today = todayOf(context);
    const { values } = await readRoutine(sql, today, input.routineId);
    const term = toTerm(values.type, input);
    const next = changeRoutine(values, term, today, context.now());
    const { from } = next.terms.at(-1)!;
    const current = termAt(values.terms, from);
    const isSame =
      Object.entries(term).every(([name, value]) => current[name as keyof RoutineTerm] === value) &&
      values.terms.every((kept) => kept.from <= from);
    if (isSame) return;
    await checkTargets(sql, term, current);
    await saveRoutineRow(sql, context, input.routineId, values, next);
  });
}

async function writeSkip(
  sql: Sql,
  context: DataContext,
  { routineId, key }: RoutinePeriodRef,
  isSkipped: boolean,
): Promise<void> {
  const today = todayOf(context);
  const routine = await readRoutine(sql, today, routineId);
  const previous = routine.periods.find(({ period_key }) => period_key === key);
  if ((previous?.is_skipped ?? false) === isSkipped) return;
  const listed = isSkipped ? waitingPeriods(routine, today) : skippedPeriods(routine, today);
  if (!listed.some((period) => period.key === key)) throw new DomainError('period_not_waiting');
  const next = isSkipped
    ? skipPeriod(previous, { routine_id: routineId, period_key: key }, context.now())
    : takePeriodSkipBack(previous!, context.now());
  await savePeriodRow(sql, context, previous, next);
}

export function skipRoutinePeriod(context: DataContext, ref: RoutinePeriodRef): Promise<void> {
  return context.database.write((sql) => writeSkip(sql, context, ref, true));
}

export function takeRoutineSkipBack(context: DataContext, ref: RoutinePeriodRef): Promise<void> {
  return context.database.write((sql) => writeSkip(sql, context, ref, false));
}

export function stopRoutine(context: DataContext, routineId: string): Promise<void> {
  return context.database.write(async (sql) => {
    const today = todayOf(context);
    const { values } = await readRoutine(sql, today, routineId);
    if (values.stopped_on !== null) return;
    await saveRoutineRow(sql, context, routineId, values, {
      ...values,
      stopped_on: today,
      updated_at: context.now(),
    });
  });
}
