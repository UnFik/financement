import { checkPaymentChange } from '@/data/bills/paymentRules';
import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { EntryInput, MoneyRecord, WriteEffects } from '@/data/types';
import { checkOpeningDates, noEffects, writeWithWallets } from '@/data/wallets/walletEffects';
import { DomainError } from '@/domain/errors';
import { checkEntry } from './entryCheck';
import { followExpense } from './expenseRefunds';
import { readRecords } from './recordReader';
import {
  insertRecord,
  readFee,
  readSavedRecord,
  removeFee,
  updateRecord,
  type NewRecordRow,
  type RecordRow,
} from './recordRows';
import { recountRefunds } from './refundRows';

async function readFeeCategoryId(sql: Sql): Promise<string> {
  const row = await sql.first<{ id: string }>(
    "SELECT id FROM categories WHERE type = 'expense' AND built_in_key = 'fee'",
  );
  if (!row) throw new DomainError('category_not_found');
  return row.id;
}

async function insertFee(
  sql: Sql,
  context: DataContext,
  { id, currency, wallet_id, local_date }: NewRecordRow,
  amount: number,
  origin?: RecordRow,
) {
  const fee: NewRecordRow = {
    id: context.newId(),
    type: 'expense',
    name: null,
    amount,
    currency,
    wallet_id,
    destination_wallet_id: null,
    category_id: await readFeeCategoryId(sql),
    transfer_id: id,
    local_date,
  };
  await insertRecord(sql, context, fee, { origin });
}

async function changeFee(
  sql: Sql,
  context: DataContext,
  transfer: RecordRow,
  amount: number | null,
) {
  const fee = await readFee(sql, transfer.id);
  if (!fee) {
    if (amount !== null) await insertFee(sql, context, transfer, amount, transfer);
  } else if (amount === null) {
    await removeFee(sql, context, fee);
  } else {
    const { wallet_id, local_date } = transfer;
    await updateRecord(sql, context, fee, { amount, wallet_id, local_date });
  }
}

const walletIdsOf = (row: Pick<RecordRow, 'wallet_id' | 'destination_wallet_id'>) => [
  row.wallet_id,
  row.destination_wallet_id,
];

interface EntryExtras {
  readonly keptCategoryIds?: readonly (string | null)[];
  readonly link?: () => Promise<void>;
  readonly origin?: Pick<RecordRow, 'created_at' | 'time_zone'>;
}

export async function writeEntry(
  sql: Sql,
  context: DataContext,
  input: EntryInput,
  { keptCategoryIds, link, origin }: EntryExtras = {},
): Promise<WriteEffects> {
  const { values, parts, fee } = await checkEntry(sql, context, input, null, keptCategoryIds);
  const { id, type, amount } = input;
  const row = { id, type, currency: amount.currency, transfer_id: null, ...values };
  const walletIds = walletIdsOf(values);
  if (!input.movesOpeningBalance) await checkOpeningDates(sql, walletIds, input.date);
  return writeWithWallets(
    sql,
    context,
    { walletIds, move: { walletIds, date: input.date, keeps: 'balance' } },
    async () => {
      await insertRecord(sql, context, row, { parts, origin });
      if (fee !== null) await insertFee(sql, context, row, fee);
      await link?.();
      await recountRefunds(sql, [id]);
    },
  );
}

export function saveRecord(context: DataContext, input: EntryInput): Promise<WriteEffects> {
  return context.database.write(async (sql) => {
    if (await readSavedRecord(sql, input.id)) return noEffects;
    return writeEntry(sql, context, input);
  });
}

async function readChangeable(sql: Sql, { id, type }: EntryInput) {
  const record = await readSavedRecord(sql, id);
  if (!record || record.row.deleted_at !== null) throw new DomainError('record_not_found');
  if (record.row.type === 'adjustment') throw new DomainError('adjustment_fixed');
  if (record.row.transfer_id !== null) throw new DomainError('fee_follows_transfer');
  if (record.row.type !== type) throw new DomainError('record_type_fixed');
  return record;
}

export function changeRecord(context: DataContext, input: EntryInput): Promise<WriteEffects> {
  return context.database.write(async (sql) => {
    const before = await readChangeable(sql, input);
    const { values, parts, fee } = await checkEntry(sql, context, input, before);
    const followAmount = await checkPaymentChange(sql, context, input);
    const walletIds = walletIdsOf(values);
    if (!input.movesOpeningBalance) await checkOpeningDates(sql, walletIds, input.date);
    return writeWithWallets(
      sql,
      context,
      {
        walletIds: [...walletIdsOf(before.row), ...walletIds],
        move: { walletIds, date: input.date, keeps: 'balance' },
      },
      async () => {
        await updateRecord(sql, context, before, values, parts);
        await changeFee(sql, context, { ...before.row, ...values }, fee);
        await followExpense(sql, context, before);
        await followAmount();
        await recountRefunds(sql, [input.id]);
      },
    );
  });
}

export async function getRecord(
  { database }: DataContext,
  id: string,
): Promise<MoneyRecord | null> {
  const condition = 'r.id = ? AND EXISTS (SELECT 1 FROM listed_records AS p WHERE p.id = r.id)';
  return (await readRecords(database, condition, [id]))[0] ?? null;
}
