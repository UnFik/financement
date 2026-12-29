import { readCategories } from '@/data/categories/categoryRows';
import type { Sql, SqlValue } from '@/data/database/types';
import type { CategoryLabel, WalletLabel, WalletType } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import { money, type CurrencyCode, type Money } from '@/domain/money';
import { countedRefunds } from './refundSql';

export interface ListedRefund {
  readonly id: string;
  readonly expenseId: string;
  readonly name: string;
  readonly date: LocalDate;
  readonly createdAt: number;
  readonly category: CategoryLabel;
  readonly wallet: WalletLabel;
  readonly shownAmount: Money;
}

interface Row {
  id: string;
  expense_id: string;
  name: string;
  local_date: LocalDate;
  created_at: number;
  category_id: string;
  wallet_id: string;
  wallet_name: string;
  wallet_type: WalletType;
  amount: number;
  currency: CurrencyCode;
}

export async function readListedRefunds(
  sql: Sql,
  condition: string,
  params: readonly SqlValue[] = [],
): Promise<ListedRefund[]> {
  const rows = await sql.all<Row>(
    `SELECT refund.*, COALESCE(wallet.shown_name, wallet.name) AS wallet_name,
       wallet.type AS wallet_type
     FROM ${countedRefunds} AS refund JOIN wallets AS wallet ON wallet.id = refund.wallet_id
     WHERE ${condition}
     ORDER BY refund.local_date DESC, refund.created_at DESC, refund.id DESC`,
    params,
  );
  if (rows.length === 0) return [];
  const categories = new Map(
    (await readCategories(sql, "type = 'expense'")).map((category) => [category.id, category]),
  );
  return rows.map((row) => ({
    id: row.id,
    expenseId: row.expense_id,
    name: row.name,
    date: row.local_date,
    createdAt: row.created_at,
    category: categories.get(row.category_id)!,
    wallet: { id: row.wallet_id, name: row.wallet_name, type: row.wallet_type },
    shownAmount: money(row.amount, row.currency),
  }));
}
