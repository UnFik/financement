import type { Sql, SqlValue } from '@/data/database/types';
import { toCategoryLabel, type CategoryLabelRow } from '@/data/categories/categoryRows';
import type { BuiltInCategoryKey, MoneyRecord, RecordPart, WalletType } from '@/data/types';
import { DomainError } from '@/domain/errors';
import { money } from '@/domain/money';
import type { RecordRow } from './recordRows';

interface CategoryColumns {
  category_id: string | null;
  category_type: 'expense' | 'income' | null;
  category_key: BuiltInCategoryKey | null;
  category_name: string | null;
  category_icon: string | null;
}

interface JoinedRow extends RecordRow, CategoryColumns {
  wallet_name: string;
  wallet_type: WalletType;
  destination_name: string | null;
  destination_type: WalletType | null;
  fee_amount: number | null;
  recorded_balance: number | null;
  real_balance: number | null;
}

interface JoinedPart extends CategoryColumns {
  record_id: string;
  amount: number;
}

const categoryColumns = `
  c.type AS category_type, c.built_in_key AS category_key,
  c.name AS category_name, c.icon AS category_icon`;

const firstHistory = (name: string) => `
  CASE WHEN r.type = 'adjustment' THEN (
    SELECT json_extract(value_after, '$.${name}') FROM change_log
    WHERE entity = 'record' AND entity_id = r.id ORDER BY change_log.id LIMIT 1
  ) END AS ${name}`;

const selectRecords = `
  SELECT r.*, ${categoryColumns},
    w.name AS wallet_name, w.type AS wallet_type,
    d.name AS destination_name, d.type AS destination_type,
    f.amount AS fee_amount,
    ${firstHistory('recorded_balance')},
    ${firstHistory('real_balance')}
  FROM records r
  JOIN wallets w ON w.id = r.wallet_id
  LEFT JOIN wallets d ON d.id = r.destination_wallet_id
  LEFT JOIN categories c ON c.id = r.category_id
  LEFT JOIN records f ON f.transfer_id = r.id
  LEFT JOIN records t ON t.id = r.transfer_id`;

const selectParts = `
  SELECT p.record_id, p.amount, p.category_id, ${categoryColumns}
  FROM records r
  JOIN record_parts p ON p.record_id = r.id
  JOIN categories c ON c.id = p.category_id`;

const newestFirst = `r.local_date DESC, r.created_at DESC,
  COALESCE(t.rowid, r.rowid) DESC, r.transfer_id IS NOT NULL`;

function required<Value>(value: Value | null): Value {
  if (value === null) throw new DomainError('database_unreadable');
  return value;
}

const categoryOf = (row: CategoryColumns) => {
  const label: CategoryLabelRow = {
    id: required(row.category_id),
    type: required(row.category_type),
    built_in_key: row.category_key,
    name: row.category_name,
    icon: row.category_icon,
  };
  return toCategoryLabel(label);
};

function toRecord(row: JoinedRow, parts: readonly RecordPart[]): MoneyRecord {
  const base = {
    id: row.id,
    amount: money(row.amount, row.currency),
    date: row.local_date,
    timeZone: row.time_zone,
    createdAt: row.created_at,
    wallet: { id: row.wallet_id, name: row.wallet_name, type: row.wallet_type },
  };
  if (row.type === 'adjustment') {
    return {
      ...base,
      kind: 'adjustment',
      recordedBalance: money(required(row.recorded_balance), row.currency),
      realBalance: money(required(row.real_balance), row.currency),
    };
  }
  if (row.transfer_id !== null) {
    return { ...base, kind: 'fee', transferId: row.transfer_id, category: categoryOf(row) };
  }
  const name = required(row.name);
  if (row.type === 'transfer') {
    return {
      ...base,
      kind: 'transfer',
      name,
      destinationWallet: {
        id: required(row.destination_wallet_id),
        name: required(row.destination_name),
        type: required(row.destination_type),
      },
      fee: row.fee_amount === null ? null : money(row.fee_amount, row.currency),
    };
  }
  if (parts.length > 0) return { ...base, kind: 'split', name, parts };
  return { ...base, kind: row.type, name, category: categoryOf(row) };
}

export async function readRecords(
  sql: Sql,
  condition: string,
  params: readonly SqlValue[] = [],
  order = newestFirst,
): Promise<MoneyRecord[]> {
  const rows = await sql.all<JoinedRow>(
    `${selectRecords} WHERE ${condition} ORDER BY ${order}`,
    params,
  );
  const partRows = await sql.all<JoinedPart>(
    `${selectParts} WHERE ${condition} ORDER BY p.position`,
    params,
  );
  const currencies = new Map(rows.map(({ id, currency }) => [id, currency]));
  const parts = new Map<string, RecordPart[]>();
  for (const row of partRows) {
    const part = {
      category: categoryOf(row),
      amount: money(row.amount, currencies.get(row.record_id)),
    };
    parts.set(row.record_id, [...(parts.get(row.record_id) ?? []), part]);
  }
  return rows.map((row) => toRecord(row, parts.get(row.id) ?? []));
}
