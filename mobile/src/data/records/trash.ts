import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { findRemovable, removeItem } from '@/data/sync/removal';
import type { ActivatedWallet, MoneyRecord } from '@/data/types';
import { writeWithWallets } from '@/data/wallets/walletEffects';
import { DomainError } from '@/domain/errors';
import { addDays, daysBetween, type LocalDate } from '@/domain/localDate';
import { deleteWithExpense, restoreWithExpense } from './expenseRefunds';
import { readRecords } from './recordReader';
import { readFee, readSavedRecord, updateRecord } from './recordRows';
import { deleteRefundRow, readRefunds } from './refundRows';

export interface DeletedRecord {
  readonly record: MoneyRecord;
  readonly deletedDate: LocalDate;
  readonly daysLeft: number;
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

export function deleteRecord(
  context: DataContext,
  id: string,
): Promise<readonly ActivatedWallet[]> {
  return context.database.write(async (sql) => {
    const { row, records } = await readWithFee(sql, id);
    if (row.deleted_at !== null) return [];
    const deletion = { deleted_at: context.now(), deleted_date: todayOf(context) };
    const walletIds = [row.wallet_id, row.destination_wallet_id];
    return writeWithWallets(sql, context, { walletIds }, async () => {
      for (const record of records) await updateRecord(sql, context, record, deletion);
      await deleteWithExpense(sql, context, id, deletion);
    });
  });
}

export function restoreRecord(
  context: DataContext,
  id: string,
): Promise<readonly ActivatedWallet[]> {
  return context.database.write(async (sql) => {
    const { row, records } = await readWithFee(sql, id);
    if (row.deleted_date === null || row.deleted_at === null) return [];
    const deletedAt = row.deleted_at;
    if (row.deleted_date <= lastExpiredDate(context)) throw new DomainError('record_not_found');
    const walletIds = [row.wallet_id, row.destination_wallet_id];
    const move = { walletIds, date: row.local_date, keeps: 'opening_balance' } as const;
    return writeWithWallets(sql, context, { walletIds, move }, async () => {
      for (const record of records) {
        await updateRecord(sql, context, record, { deleted_at: null, deleted_date: null });
      }
      await restoreWithExpense(sql, context, id, deletedAt);
    });
  });
}

export async function listDeletedRecords(context: DataContext): Promise<DeletedRecord[]> {
  const { database } = context;
  const condition = 'r.deleted_date > ? AND r.transfer_id IS NULL';
  const params = [lastExpiredDate(context)];
  const records = await readRecords(database, condition, params, 'r.deleted_at DESC, r.id DESC');
  const rows = await database.all<{ id: string; deleted_date: LocalDate }>(
    `SELECT r.id, r.deleted_date FROM records r WHERE ${condition}`,
    params,
  );
  const dates = new Map(rows.map(({ id, deleted_date }) => [id, deleted_date]));
  return records.flatMap((record) => {
    const deletedDate = dates.get(record.id);
    if (!deletedDate) return [];
    const days = Math.max(0, daysBetween(deletedDate, todayOf(context)));
    return [{ record, deletedDate, daysLeft: daysInTrash - days }];
  });
}

async function removeExpiredRefunds(sql: Sql, lastDate: LocalDate) {
  const expired = await sql.all<{ id: string }>(
    `SELECT refunds.id FROM refunds JOIN records ON records.id = refunds.expense_id
     WHERE refunds.deleted_date <= ? AND records.deleted_at IS NOT refunds.deleted_at`,
    [lastDate],
  );
  for (const { id } of expired) await deleteRefundRow(sql, id);
}

export function removeExpiredRecords(context: DataContext): Promise<void> {
  return context.database.write(async (sql) => {
    const lastDate = lastExpiredDate(context);
    await removeExpiredRefunds(sql, lastDate);
    const expired = await sql.all<{ id: string }>(
      `SELECT id FROM records WHERE deleted_date <= ? AND transfer_id IS NULL
       AND NOT EXISTS (SELECT 1 FROM refunds
         WHERE expense_id = records.id AND refunds.deleted_at IS NULL)`,
      [lastDate],
    );
    for (const { id } of await findRemovable(sql, 'record', expired)) {
      for (const refund of await readRefunds(sql, id)) await deleteRefundRow(sql, refund.id);
      await removeItem(sql, context, { type: 'record', id });
    }
  });
}
