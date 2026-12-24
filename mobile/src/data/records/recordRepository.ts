import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { EntryInput, MoneyRecord } from '@/data/types';
import { checkOpeningDates, writeWithWallets } from '@/data/wallets/walletEffects';
import { DomainError } from '@/domain/errors';
import { checkEntry } from './entryCheck';
import { readRecords } from './recordReader';
import { insertRecord, readSavedRecord, type NewRecordRow } from './recordRows';

async function readFeeCategoryId(sql: Sql): Promise<string> {
  const row = await sql.first<{ id: string }>(
    "SELECT id FROM categories WHERE type = 'expense' AND built_in_key = 'fee'",
  );
  if (!row) throw new DomainError('category_not_found');
  return row.id;
}

async function insertFee(sql: Sql, context: DataContext, transfer: NewRecordRow, amount: number) {
  await insertRecord(sql, context, {
    ...transfer,
    id: context.newId(),
    type: 'expense',
    name: null,
    amount,
    destination_wallet_id: null,
    category_id: await readFeeCategoryId(sql),
    transfer_id: transfer.id,
  });
}

export function saveRecord(context: DataContext, input: EntryInput): Promise<void> {
  return context.database.write(async (sql) => {
    if (await readSavedRecord(sql, input.id)) return;
    const { values, parts, fee } = await checkEntry(sql, context, input);
    const { id, type, amount } = input;
    const row = { id, type, currency: amount.currency, transfer_id: null, ...values };
    const walletIds = [values.wallet_id, values.destination_wallet_id];
    if (!input.movesOpeningBalance) await checkOpeningDates(sql, walletIds, input.date);
    await writeWithWallets(
      sql,
      context,
      { walletIds, move: { walletIds, date: input.date, keeps: 'balance' } },
      async () => {
        await insertRecord(sql, context, row, { parts });
        if (fee !== null) await insertFee(sql, context, row, fee);
      },
    );
  });
}

export async function getRecord(
  { database }: DataContext,
  id: string,
): Promise<MoneyRecord | null> {
  return (await readRecords(database, 'r.id = ? AND r.deleted_at IS NULL', [id]))[0] ?? null;
}
