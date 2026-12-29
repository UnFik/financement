import type { DataContext } from '@/data/context';
import type { Sql, SqlValue } from '@/data/database/types';
import { countedRefunds } from '@/data/records/refundSql';
import type { Wallet } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import { readWallet } from './walletRows';

export interface WalletMovement {
  readonly moneyIn: Money;
  readonly moneyOut: Money;
  readonly adjustments: Money;
}

export interface WalletCalculation extends WalletMovement {
  readonly openingBalance: Money;
  readonly openingDate: LocalDate;
  readonly balance: Money;
}

export async function readMovement(
  sql: Sql,
  { id, balance: { currency } }: Wallet,
  condition = 'TRUE',
  params: readonly SqlValue[] = [],
): Promise<WalletMovement> {
  const row = await sql.first<{ money_in: number; money_out: number; adjustments: number }>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' OR destination_wallet_id = ? THEN amount END), 0)
         AS money_in,
       COALESCE(SUM(CASE WHEN wallet_id = ? AND type IN ('expense', 'transfer') THEN amount END), 0)
         AS money_out,
       COALESCE(SUM(CASE WHEN type = 'adjustment' THEN amount END), 0) AS adjustments
     FROM present_records
     WHERE (wallet_id = ? OR destination_wallet_id = ?) AND ${condition}`,
    [id, id, id, id, ...params],
  );
  const refunded = await sql.first<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM ${countedRefunds}
     WHERE wallet_id = ? AND ${condition}`,
    [id, ...params],
  );
  return {
    moneyIn: money(row?.money_in ?? 0, currency),
    moneyOut: money((row?.money_out ?? 0) - (refunded?.total ?? 0), currency),
    adjustments: money(row?.adjustments ?? 0, currency),
  };
}

export async function getWalletCalculation(
  { database }: DataContext,
  walletId: string,
): Promise<WalletCalculation> {
  const wallet = await readWallet(database, walletId);
  const { openingBalance, openingDate, balance } = wallet;
  return {
    openingBalance,
    openingDate,
    balance,
    ...(await readMovement(database, wallet)),
  };
}
