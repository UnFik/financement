import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { checkEntry } from '@/data/records/entryCheck';
import { readFee, readSavedRecord, removeFee, updateRecord } from '@/data/records/recordRows';
import type { SavedRecord } from '@/data/records/recordRows';
import { writeEntry } from '@/data/records/recordRepository';
import type { EntryInput, WriteEffects } from '@/data/types';
import { checkOpeningDates, noEffects, writeWithWallets } from '@/data/wallets/walletEffects';
import { waitingPeriods, type RoutinePeriod, type RoutineType } from '@/domain/bills/routines';
import { DomainError } from '@/domain/errors';
import type { Money } from '@/domain/money';
import { amountProblem } from '@/domain/records/entryAmount';
import { throwProblems } from '@/domain/records/inputError';
import { routineRecordId } from './ids';
import { readRoutine } from './routineRows';
import type { RoutinePeriodRef } from './routines';

export interface RoutineConfirmation extends RoutinePeriodRef {
  readonly amount: Money;
  readonly movesOpeningBalance?: boolean;
}

interface Origin {
  readonly created_at: number;
  readonly time_zone: string;
}

function toEntry(
  type: RoutineType,
  period: RoutinePeriod,
  { amount, movesOpeningBalance }: RoutineConfirmation,
): EntryInput {
  const { routineId, key, name, date, walletId, toWalletId, categoryId } = period;
  const id = routineRecordId(routineId, key);
  const base = { id, amount, name, date, walletId, movesOpeningBalance };
  return type === 'transfer'
    ? { ...base, type, destinationWalletId: toWalletId, fee: null }
    : { ...base, type, categoryId };
}

async function bringBack(
  sql: Sql,
  context: DataContext,
  input: EntryInput,
  trashed: SavedRecord,
  origin: Origin,
): Promise<WriteEffects> {
  const { values } = await checkEntry(sql, context, input, null, [input.categoryId ?? null]);
  const walletIds = [values.wallet_id, values.destination_wallet_id];
  if (!input.movesOpeningBalance) await checkOpeningDates(sql, walletIds, input.date);
  return writeWithWallets(
    sql,
    context,
    { walletIds, move: { walletIds, date: input.date, keeps: 'balance' } },
    async () => {
      const fee = await readFee(sql, input.id);
      if (fee) await removeFee(sql, context, fee);
      const restored = { ...values, ...origin, deleted_at: null, deleted_date: null };
      await updateRecord(sql, context, trashed, restored, []);
    },
  );
}

export function confirmRoutinePeriod(
  context: DataContext,
  confirmation: RoutineConfirmation,
): Promise<WriteEffects> {
  const { routineId, key, amount } = confirmation;
  throwProblems({ amount: amountProblem(amount) });
  return context.database.write(async (sql) => {
    const saved = await readSavedRecord(sql, routineRecordId(routineId, key));
    if (saved && saved.row.deleted_at === null) return noEffects;
    const today = todayOf(context);
    const routine = await readRoutine(sql, today, routineId);
    const period = waitingPeriods(routine, today).find((waiting) => waiting.key === key);
    if (!period) throw new DomainError('period_not_waiting');
    const input = toEntry(routine.values.type, period, confirmation);
    const origin = {
      created_at: Date.parse(`${period.date}T00:00:00Z`),
      time_zone: routine.values.time_zone,
    };
    if (saved) return bringBack(sql, context, input, saved, origin);
    return writeEntry(sql, context, input, { keptCategoryIds: [period.categoryId], origin });
  });
}
