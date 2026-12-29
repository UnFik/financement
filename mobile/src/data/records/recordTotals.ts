import type { DataContext } from '@/data/context';
import { readWallet } from '@/data/wallets/walletRows';
import { readMovement } from '@/data/wallets/walletTotals';
import type { LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import type { Period } from '@/domain/period';
import { countedRefunds } from './refundSql';

export interface PeriodTotals {
  readonly moneyIn: Money;
  readonly moneyOut: Money;
}

export async function getPeriodTotals(
  { database }: DataContext,
  { start, end }: Period,
): Promise<PeriodTotals> {
  const row = await database.first<{ money_in: number; money_out: number }>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS money_in,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0)
         - (SELECT COALESCE(SUM(amount), 0) FROM ${countedRefunds}
            WHERE local_date BETWEEN ? AND ?) AS money_out
     FROM present_records WHERE local_date BETWEEN ? AND ?`,
    [start, end, start, end],
  );
  return { moneyIn: money(row?.money_in ?? 0), moneyOut: money(row?.money_out ?? 0) };
}

export async function getWalletTotals(
  { database }: DataContext,
  walletId: string,
  { start, end }: Period,
): Promise<PeriodTotals> {
  const wallet = await readWallet(database, walletId);
  const movement = await readMovement(database, wallet, 'local_date BETWEEN ? AND ?', [start, end]);
  return { moneyIn: movement.moneyIn, moneyOut: movement.moneyOut };
}

export async function hasRecords({ database }: DataContext): Promise<boolean> {
  return (await database.first('SELECT 1 FROM present_records LIMIT 1')) !== null;
}

export async function getOldestRecordDate({ database }: DataContext): Promise<LocalDate | null> {
  const row = await database.first<{ oldest: LocalDate | null }>(
    'SELECT MIN(local_date) AS oldest FROM present_records',
  );
  return row?.oldest ?? null;
}
