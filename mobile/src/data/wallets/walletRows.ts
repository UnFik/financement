import type { DataContext } from '@/data/context';
import type { Sql, SqlValue } from '@/data/database/types';
import { saveHistory } from '@/data/records/history';
import { countedRefunds } from '@/data/records/refundSql';
import { refreshWalletNames } from '@/data/sync/shownNames';
import type { Wallet } from '@/data/types';
import { DomainError } from '@/domain/errors';
import type { LocalDate } from '@/domain/localDate';
import { money, type CurrencyCode } from '@/domain/money';
import type { WalletType } from '@/domain/wallets/walletType';

interface WalletRow {
  id: string;
  name: string;
  type: WalletType;
  currency: CurrencyCode;
  opening_balance: number;
  opening_date: LocalDate;
  archived_at: number | null;
  balance: number;
}

export interface WalletValues {
  name: string;
  type: WalletType;
  opening_balance: number;
  opening_date: LocalDate;
  archived_at: number | null;
}

const selectWallets = `
  SELECT id, COALESCE(shown_name, name) AS name, type, currency, opening_balance, archived_at,
    MIN(
      opening_date,
      COALESCE((
        SELECT MIN(local_date) FROM present_records WHERE wallet_id = wallets.id
      ), opening_date),
      COALESCE((
        SELECT MIN(local_date) FROM present_records
        WHERE destination_wallet_id = wallets.id AND destination_wallet_id IS NOT NULL
      ), opening_date)
    ) AS opening_date,
    opening_balance
    + COALESCE((
        SELECT SUM(CASE WHEN type IN ('income', 'adjustment') THEN amount ELSE -amount END)
        FROM present_records WHERE wallet_id = wallets.id
      ), 0)
    + COALESCE((
        SELECT SUM(amount) FROM present_records
        WHERE destination_wallet_id = wallets.id AND destination_wallet_id IS NOT NULL
      ), 0)
    + COALESCE((
        SELECT SUM(amount) FROM ${countedRefunds} WHERE wallet_id = wallets.id
      ), 0) AS balance
  FROM wallets`;

const toWallet = (row: WalletRow): Wallet => ({
  id: row.id,
  name: row.name,
  type: row.type,
  openingBalance: money(row.opening_balance, row.currency),
  openingDate: row.opening_date,
  balance: money(row.balance, row.currency),
  isArchived: row.archived_at !== null,
});

export async function readWallets(
  sql: Sql,
  condition: string,
  params: readonly SqlValue[] = [],
): Promise<Wallet[]> {
  const rows = await sql.all<WalletRow>(
    `${selectWallets} WHERE ${condition} ORDER BY created_at, id`,
    params,
  );
  return rows.map(toWallet);
}

export async function findWallet(sql: Sql, id: string): Promise<Wallet | null> {
  return (await readWallets(sql, 'id = ?', [id]))[0] ?? null;
}

export async function readWallet(sql: Sql, id: string): Promise<Wallet> {
  const wallet = await findWallet(sql, id);
  if (!wallet) throw new DomainError('wallet_not_found');
  return wallet;
}

const readValues = (sql: Sql, id: string) =>
  sql.first<object>('SELECT * FROM wallets WHERE id = ?', [id]);

export async function updateWallet(
  sql: Sql,
  context: Pick<DataContext, 'now' | 'newId'>,
  id: string,
  values: Partial<WalletValues>,
): Promise<void> {
  const before = await readValues(sql, id);
  const entries = Object.entries({ ...values, updated_at: context.now() });
  await sql.run(
    `UPDATE wallets SET ${entries.map(([name]) => `${name} = ?`).join(', ')} WHERE id = ?`,
    [...entries.map(([, value]) => value), id],
  );
  const after = await readValues(sql, id);
  await saveHistory(sql, context, { entity: 'wallet', id, before, after });
  if (values.name !== undefined) await refreshWalletNames(sql);
}

export async function addWallet(
  sql: Sql,
  context: Pick<DataContext, 'now' | 'newId'>,
  id: string,
  { name, type, opening_balance, opening_date }: Omit<WalletValues, 'archived_at'>,
  currency: CurrencyCode,
): Promise<void> {
  const now = context.now();
  await sql.run(
    `INSERT INTO wallets
       (id, name, type, currency, opening_balance, opening_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, name, type, currency, opening_balance, opening_date, now, now],
  );
  await saveHistory(sql, context, {
    entity: 'wallet',
    id,
    before: null,
    after: await readValues(sql, id),
  });
  await refreshWalletNames(sql);
}
