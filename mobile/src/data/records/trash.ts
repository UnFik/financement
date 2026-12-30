import { readPaymentLink } from '@/data/bills/billRows';
import { checkPaymentRestore } from '@/data/bills/paymentRules';
import { todayOf, type DataContext } from '@/data/context';
import { takeSkipAwayOfRecord } from '@/data/routines/routineRows';
import type { Sql } from '@/data/database/types';
import { findRemovable, removeItem } from '@/data/sync/removal';
import type { MoneyRecord, WriteEffects } from '@/data/types';
import { noEffects, writeWithWallets } from '@/data/wallets/walletEffects';
import { DomainError } from '@/domain/errors';
import { addDays, daysBetween, type LocalDate } from '@/domain/localDate';
import { deleteWithExpense, restoreWithExpense } from './expenseRefunds';
import { readRecords } from './recordReader';
import { readFee, readSavedRecord, updateRecord } from './recordRows';
import { readRefunds, recountRefunds } from './refundRows';

export interface DeletedRecord {
  readonly record: MoneyRecord;
  readonly deletedDate: LocalDate;
  readonly daysLeft: number;
  readonly hasRefunds: boolean;
}

const daysInTrash = 30;

const lastExpiredDate = (context: DataContext) => addDays(todayOf(context), -daysInTrash);

async function readWithFee(sql: Sql, id: string) {
  const record = await readSavedRecord(sql, id);
  if (!record) throw new DomainError('record_not_found');
  if (record.row.transfer_id !== null) throw new DomainError('fee_follows_transfer');
  const fee = await readFee(sql, id);
  return { row: record.row, records: fee ? [record, fee] : [record] };
}

export async function deleteRecordIn(
  sql: Sql,
  context: DataContext,
  id: string,
): Promise<WriteEffects> {
  const { row, records } = await readWithFee(sql, id);
  if (row.deleted_at !== null) return noEffects;
  const deletion = { deleted_at: context.now(), deleted_date: todayOf(context) };
  const walletIds = [row.wallet_id, row.destination_wallet_id];
  return writeWithWallets(sql, context, { walletIds }, async () => {
    for (const record of records) await updateRecord(sql, context, record, deletion);
    await deleteWithExpense(sql, context, id, deletion);
  });
}

export function deleteRecord(context: DataContext, id: string): Promise<WriteEffects> {
  return context.database.write((sql) => deleteRecordIn(sql, context, id));
}

async function bringBack(
  sql: Sql,
  context: DataContext,
  { row, records }: Awaited<ReturnType<typeof readWithFee>>,
  write: () => Promise<void>,
): Promise<WriteEffects> {
  const walletIds = [row.wallet_id, row.destination_wallet_id];
  const move = { walletIds, date: row.local_date, keeps: 'opening_balance' } as const;
  return writeWithWallets(sql, context, { walletIds, move }, async () => {
    for (const record of records) {
      await updateRecord(sql, context, record, { deleted_at: null, deleted_date: null });
    }
    await write();
  });
}

export async function keepRefundedExpense(
  sql: Sql,
  context: DataContext,
  id: string,
): Promise<void> {
  await bringBack(sql, context, await readWithFee(sql, id), () => recountRefunds(sql, [id]));
}

export async function deleteKeptRefunds(sql: Sql, context: DataContext, id: string): Promise<void> {
  const { row } = await readWithFee(sql, id);
  const { deleted_at: deletedAt, deleted_date: deletedDate } = row;
  if (deletedAt === null || deletedDate === null) return;
  const walletIds = [row.wallet_id, row.destination_wallet_id];
  await writeWithWallets(sql, context, { walletIds }, () =>
    deleteWithExpense(sql, context, id, { deleted_at: deletedAt, deleted_date: deletedDate }),
  );
}

export function restoreRecord(context: DataContext, id: string): Promise<WriteEffects> {
  return context.database.write(async (sql) => {
    const { row, records } = await readWithFee(sql, id);
    if (row.deleted_date === null || row.deleted_at === null) return noEffects;
    const deletedAt = row.deleted_at;
    if (row.deleted_date <= lastExpiredDate(context)) throw new DomainError('record_not_found');
    await checkPaymentRestore(sql, context, id);
    await takeSkipAwayOfRecord(sql, context, id);
    return bringBack(sql, context, { row, records }, () =>
      restoreWithExpense(sql, context, id, deletedAt),
    );
  });
}

export async function listDeletedRecords(context: DataContext): Promise<DeletedRecord[]> {
  const { database } = context;
  const condition = 'r.deleted_date > ? AND r.transfer_id IS NULL';
  const params = [lastExpiredDate(context)];
  const records = await readRecords(database, condition, params, 'r.deleted_at DESC, r.id DESC');
  const rows = await database.all<{ id: string; deleted_date: LocalDate; has_refunds: number }>(
    `SELECT r.id, r.deleted_date, EXISTS (SELECT 1 FROM refunds
       WHERE refunds.expense_id = r.id AND refunds.deleted_at = r.deleted_at) AS has_refunds
     FROM records r WHERE ${condition}`,
    params,
  );
  const deleted = new Map(rows.map((row) => [row.id, row]));
  return records.flatMap((record) => {
    const row = deleted.get(record.id);
    if (!row) return [];
    const days = Math.max(0, daysBetween(row.deleted_date, todayOf(context)));
    return [
      {
        record,
        deletedDate: row.deleted_date,
        daysLeft: daysInTrash - days,
        hasRefunds: row.has_refunds === 1,
      },
    ];
  });
}

async function removeRefunds(
  sql: Sql,
  context: DataContext,
  refunds: readonly { readonly id: string }[],
) {
  for (const { id } of await findRemovable(sql, 'refund', refunds)) {
    await removeItem(sql, context, { type: 'refund', id });
  }
}

async function removeExpiredRefunds(sql: Sql, context: DataContext, lastDate: LocalDate) {
  const expired = await sql.all<{ id: string }>(
    `SELECT refunds.id FROM refunds JOIN records ON records.id = refunds.expense_id
     WHERE refunds.deleted_date <= ? AND records.deleted_at IS NOT refunds.deleted_at`,
    [lastDate],
  );
  await removeRefunds(sql, context, expired);
}

export function removeExpiredRecords(context: DataContext): Promise<void> {
  return context.database.write(async (sql) => {
    const lastDate = lastExpiredDate(context);
    await removeExpiredRefunds(sql, context, lastDate);
    const expired = await sql.all<{ id: string }>(
      `SELECT id FROM records WHERE deleted_date <= ? AND transfer_id IS NULL
       AND NOT EXISTS (SELECT 1 FROM refunds
         WHERE expense_id = records.id AND refunds.deleted_at IS NULL)`,
      [lastDate],
    );
    for (const { id } of await findRemovable(sql, 'record', expired)) {
      await removeRefunds(sql, context, await readRefunds(sql, id));
      const link = await readPaymentLink(sql, id);
      if (link) await removeItem(sql, context, { type: 'payment', id: link.id });
      await removeItem(sql, context, { type: 'record', id });
    }
  });
}
