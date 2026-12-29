import type { Sql, SqlValue } from '@/data/database/types';
import { isSameValue, type ItemValues } from '@/domain/sync/values';
import type { ItemRef, SyncedType } from './outbox';

export interface HistoryPart {
  readonly entry_id: string;
  readonly item?: string;
  readonly at: number;
  readonly before: ItemValues | null;
  readonly after?: ItemValues | null;
}

export interface ItemContent {
  readonly values: ItemValues | null;
  readonly history: readonly HistoryPart[];
}

interface LogRow {
  entry_id: string;
  entity_id: string;
  changed_at: number;
  value_before: string | null;
  value_after: string | null;
}

type Row = Record<string, SqlValue>;

const recordColumns = [
  'id',
  'type',
  'name',
  'amount',
  'currency',
  'wallet_id',
  'destination_wallet_id',
  'category_id',
  'transfer_id',
  'local_date',
  'time_zone',
  'created_at',
  'updated_at',
  'deleted_at',
  'deleted_date',
  'recorded_balance',
  'real_balance',
];

const tables = {
  wallet: {
    name: 'wallets',
    columns: [
      'id',
      'name',
      'type',
      'currency',
      'opening_balance',
      'opening_date',
      'created_at',
      'updated_at',
      'archived_at',
    ],
  },
  category: {
    name: 'categories',
    columns: [
      'id',
      'type',
      'built_in_key',
      'name',
      'icon',
      'position',
      'created_at',
      'updated_at',
      'archived_at',
    ],
  },
  record: { name: 'records', columns: recordColumns },
  favorite: {
    name: 'favorites',
    columns: ['id', 'record_type', 'name', 'created_at', 'updated_at', 'last_used_at'],
  },
} as const;

const readRow = (sql: Sql, type: Exclude<SyncedType, 'phone'>, id: string, by = 'id') =>
  sql.first<Row>(
    `SELECT ${tables[type].columns.join(', ')} FROM ${tables[type].name} WHERE ${by} = ?`,
    [id],
  );

export async function readItem(sql: Sql, { type, id }: ItemRef): Promise<ItemValues | null> {
  if (type === 'phone') {
    return sql.first<Row>('SELECT phone_id AS id, name FROM sync_phones WHERE phone_id = ?', [id]);
  }
  const row = await readRow(sql, type, id);
  if (!row || type !== 'record') return row;
  if (row.type === 'transfer') return { ...row, fee: await readRow(sql, type, id, 'transfer_id') };
  const parts = await sql.all<Row>(
    'SELECT category_id, amount FROM record_parts WHERE record_id = ? ORDER BY position',
    [id],
  );
  return parts.length > 0 ? { ...row, parts } : row;
}

const readLog = (sql: Sql, { type, id }: ItemRef, onlyUnsent: boolean) =>
  sql.all<LogRow>(
    `SELECT entry_id, entity_id, changed_at, value_before, value_after FROM change_log
     WHERE ${onlyUnsent ? 'is_sent = 0 AND' : ''} id IN (
       SELECT id FROM change_log WHERE entity = ? AND entity_id = ?
       UNION
       SELECT id FROM change_log WHERE entity = 'record' AND ? = 'record'
         AND json_extract(COALESCE(value_after, value_before), '$.transfer_id') = ?
     ) ORDER BY changed_at, entry_id`,
    [type, id, type, id],
  );

const toValues = (text: string | null) => (text === null ? null : (JSON.parse(text) as ItemValues));

function presentValues(values: ItemValues | null, item: ItemRef, entity: string) {
  if (entity === item.id) {
    if (!values) return null;
    return Object.fromEntries(Object.entries(values).filter(([name]) => name !== 'fee'));
  }
  const fee = values?.fee as ItemValues | null | undefined;
  return fee?.id === entity ? fee : null;
}

function nextValues(
  history: readonly HistoryPart[],
  index: number,
  item: ItemRef,
  values: ItemValues | null,
) {
  const entity = history[index]?.item ?? item.id;
  const next = history.slice(index + 1).find((part) => (part.item ?? item.id) === entity);
  return next ? next.before : presentValues(values, item, entity);
}

export async function readHistory(
  sql: Sql,
  item: ItemRef,
  values: ItemValues | null,
  onlyUnsent: boolean,
): Promise<HistoryPart[]> {
  const rows = await readLog(sql, item, onlyUnsent);
  const history = rows.map(({ entry_id, entity_id, changed_at, value_before }) => ({
    entry_id,
    ...(entity_id !== item.id && { item: entity_id }),
    at: changed_at,
    before: toValues(value_before),
  }));
  return history.map((part, index) => {
    const after = toValues(rows[index]?.value_after ?? null);
    const isKnown = isSameValue(after, nextValues(history, index, item, values));
    return isKnown ? part : { ...part, after };
  });
}

export async function writeHistory(
  sql: Sql,
  item: ItemRef,
  { values, history }: ItemContent,
): Promise<void> {
  for (const [index, part] of history.entries()) {
    const after = 'after' in part ? part.after : nextValues(history, index, item, values);
    if (!part.before && !after) continue;
    await sql.run(
      `INSERT INTO change_log
         (entry_id, entity, entity_id, changed_at, value_before, value_after, is_sent)
       VALUES (?, ?, ?, ?, ?, ?, 1) ON CONFLICT (entry_id) DO UPDATE SET is_sent = 1`,
      [
        part.entry_id,
        item.type,
        part.item ?? item.id,
        part.at,
        part.before && JSON.stringify(part.before),
        after ? JSON.stringify(after) : null,
      ],
    );
  }
}

async function writeRow(sql: Sql, type: Exclude<SyncedType, 'phone'>, values: ItemValues) {
  const { name, columns } = tables[type];
  const updates = columns.map((column) => `${column} = excluded.${column}`).join(', ');
  await sql.run(
    `INSERT INTO ${name} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})
     ON CONFLICT (id) DO UPDATE SET ${updates}`,
    columns.map((column) => (values[column] ?? null) as SqlValue),
  );
}

export async function writeItem(sql: Sql, { type, id }: ItemRef, values: ItemValues) {
  if (type === 'phone') {
    await sql.run(
      `INSERT INTO sync_phones (phone_id, name) VALUES (?, ?)
       ON CONFLICT (phone_id) DO UPDATE SET name = excluded.name`,
      [id, typeof values.name === 'string' ? values.name : null],
    );
    return;
  }
  if (type !== 'record') return writeRow(sql, type, values);
  const fee = (values.fee ?? null) as ItemValues | null;
  await sql.run('DELETE FROM record_parts WHERE record_id = ?', [id]);
  await sql.run('DELETE FROM records WHERE transfer_id = ?', [id]);
  await writeRow(sql, type, values);
  const parts = (values.parts ?? []) as readonly Row[];
  for (const [index, { category_id = null, amount = null }] of parts.entries()) {
    await sql.run(
      'INSERT INTO record_parts (record_id, category_id, amount, position) VALUES (?, ?, ?, ?)',
      [id, category_id, amount, index + 1],
    );
  }
  if (fee) await writeRow(sql, type, fee);
}

export async function deleteHistory(sql: Sql, { type, id }: ItemRef) {
  await sql.run(
    `DELETE FROM change_log WHERE (entity = ? AND entity_id = ?)
       OR (? = 'record' AND entity = 'record'
         AND json_extract(COALESCE(value_after, value_before), '$.transfer_id') = ?)`,
    [type, id, type, id],
  );
}

export async function deleteItem(sql: Sql, item: ItemRef) {
  if (item.type === 'phone') return;
  await deleteHistory(sql, item);
  await sql.run(`DELETE FROM ${tables[item.type].name} WHERE id = ?`, [item.id]);
}

export async function hasEachNeed(sql: Sql, { type }: ItemRef, values: ItemValues) {
  if (type !== 'record') return true;
  const parts = (values.parts ?? []) as readonly ItemValues[];
  const fee = (values.fee ?? {}) as ItemValues;
  const wallets = [values.wallet_id, values.destination_wallet_id, fee.wallet_id];
  const categories = [values, fee, ...parts].map(({ category_id: id }) => id);
  return (await hasAll(sql, 'wallets', wallets)) && hasAll(sql, 'categories', categories);
}

async function hasAll(sql: Sql, table: 'wallets' | 'categories', ids: readonly unknown[]) {
  const needed = [...new Set(ids.filter((id) => typeof id === 'string'))];
  const row = await sql.first<{ total: number }>(
    `SELECT count(*) AS total FROM ${table} WHERE id IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(needed)],
  );
  return row?.total === needed.length;
}
