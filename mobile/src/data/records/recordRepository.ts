import type { DataContext } from '@/data/context';
import type { EntryInput, MoneyRecord } from '@/data/types';
import { checkEntry } from './entryCheck';
import { readRecords } from './recordReader';
import { insertRecord, readSavedRecord } from './recordRows';

export function saveRecord(context: DataContext, input: EntryInput): Promise<void> {
  return context.database.write(async (sql) => {
    if (await readSavedRecord(sql, input.id)) return;
    const { values, parts } = await checkEntry(sql, context, input);
    const { id, type, amount } = input;
    await insertRecord(
      sql,
      context,
      { id, type, currency: amount.currency, transfer_id: null, ...values },
      parts,
    );
  });
}

export async function getRecord(
  { database }: DataContext,
  id: string,
): Promise<MoneyRecord | null> {
  return (await readRecords(database, 'r.id = ? AND r.deleted_at IS NULL', [id]))[0] ?? null;
}
