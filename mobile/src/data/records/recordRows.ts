import type { DataContext } from '@/data/context';
import type { Sql, SqlValue } from '@/data/database/types';
import { removeDataWarning } from '@/data/settings/introduction';
import type { RecordType } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import type { CurrencyCode } from '@/domain/money';
import { saveHistory } from './history';

export interface RecordValues {
  name: string | null;
  amount: number;
  wallet_id: string;
  destination_wallet_id: string | null;
  category_id: string | null;
  local_date: LocalDate;
}

export interface NewRecordRow extends RecordValues {
  id: string;
  type: RecordType;
  currency: CurrencyCode;
  transfer_id: string | null;
  recorded_balance?: number | null;
  real_balance?: number | null;
}

export interface RecordRow extends NewRecordRow {
  recorded_balance: number | null;
  real_balance: number | null;
  time_zone: string;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  deleted_date: LocalDate | null;
}

export interface PartRow {
  category_id: string;
  amount: number;
}

export interface SavedRecord {
  readonly row: RecordRow;
  readonly parts: readonly PartRow[];
}

export const toHistoryValue = ({ row, parts }: SavedRecord) =>
  parts.length > 0 ? { ...row, parts } : row;

export async function readSavedRecord(sql: Sql, id: string): Promise<SavedRecord | null> {
  const row = await sql.first<RecordRow>('SELECT * FROM records WHERE id = ?', [id]);
  if (!row) return null;
  const parts = await sql.all<PartRow>(
    'SELECT category_id, amount FROM record_parts WHERE record_id = ? ORDER BY position',
    [id],
  );
  return { row, parts };
}

export async function readFee(sql: Sql, transferId: string): Promise<SavedRecord | null> {
  const row = await sql.first<RecordRow>('SELECT * FROM records WHERE transfer_id = ?', [
    transferId,
  ]);
  return row && { row, parts: [] };
}

async function insertParts(sql: Sql, id: string, parts: readonly PartRow[]) {
  for (const [index, part] of parts.entries()) {
    await sql.run(
      'INSERT INTO record_parts (record_id, category_id, amount, position) VALUES (?, ?, ?, ?)',
      [id, part.category_id, part.amount, index + 1],
    );
  }
}

interface InsertOptions {
  readonly parts?: readonly PartRow[];
  readonly origin?: Pick<RecordRow, 'created_at' | 'time_zone'>;
}

export async function insertRecord(
  sql: Sql,
  context: Pick<DataContext, 'now' | 'newId' | 'timeZone'>,
  newRow: NewRecordRow,
  { parts = [], origin }: InsertOptions = {},
): Promise<void> {
  const now = context.now();
  const row: RecordRow = {
    recorded_balance: null,
    real_balance: null,
    ...newRow,
    time_zone: origin?.time_zone ?? context.timeZone(),
    created_at: origin?.created_at ?? now,
    updated_at: now,
    deleted_at: null,
    deleted_date: null,
  };
  const names = Object.keys(row);
  await sql.run(
    `INSERT INTO records (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
    Object.values(row) as SqlValue[],
  );
  await insertParts(sql, row.id, parts);
  await removeDataWarning(sql);
  const after = toHistoryValue({ row, parts });
  await saveHistory(sql, context, { entity: 'record', id: row.id, before: null, after });
}

export async function updateRecord(
  sql: Sql,
  context: Pick<DataContext, 'now' | 'newId'>,
  before: SavedRecord,
  values: Partial<RecordRow>,
  parts: readonly PartRow[] = before.parts,
): Promise<void> {
  const { id } = before.row;
  const hasNewParts = JSON.stringify(parts) !== JSON.stringify(before.parts);
  const isSame = JSON.stringify({ ...before.row, ...values }) === JSON.stringify(before.row);
  if (isSame && !hasNewParts) return;
  const row = { ...before.row, ...values, updated_at: context.now() };
  const names = Object.keys(values).concat('updated_at') as (keyof RecordRow)[];
  await sql.run(
    `UPDATE records SET ${names.map((name) => `${name} = ?`).join(', ')} WHERE id = ?`,
    [...names.map((name) => row[name]), id],
  );
  if (hasNewParts) {
    await sql.run('DELETE FROM record_parts WHERE record_id = ?', [id]);
    await insertParts(sql, id, parts);
  }
  await saveHistory(sql, context, {
    entity: 'record',
    id,
    before: toHistoryValue(before),
    after: toHistoryValue({ row, parts }),
  });
}

export async function removeFee(
  sql: Sql,
  context: Pick<DataContext, 'now' | 'newId'>,
  fee: SavedRecord,
): Promise<void> {
  await sql.run('DELETE FROM records WHERE id = ?', [fee.row.id]);
  await saveHistory(sql, context, {
    entity: 'record',
    id: fee.row.id,
    before: toHistoryValue(fee),
    after: null,
  });
}
