import type { Sql, SqlValue } from '@/data/database/types';
import { isSameValue, type ItemValues } from '@/domain/sync/values';
import { groupBy } from './groupBy';
import { keyOf, type ItemRef, type SyncedType } from './outbox';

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
  key: string;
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
  limit: {
    name: 'limits',
    columns: [
      'id',
      'category_id',
      'period_start',
      'tag',
      'made_in',
      'amount',
      'moves',
      'without',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    json: ['moves', 'without'],
  },
  move: {
    name: 'limit_moves',
    columns: [
      'id',
      'source_id',
      'target_id',
      'amount',
      'bases',
      'over',
      'instead_of',
      'turn',
      'is_based_again',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    json: ['bases', 'over', 'instead_of'],
    flags: ['is_based_again'],
  },
  start_day: {
    name: 'start_day',
    columns: ['id', 'changes', 'steps', 'updated_at'],
    json: ['changes', 'steps'],
  },
  refund: {
    name: 'refunds',
    columns: [
      'id',
      'expense_id',
      'category_id',
      'amount',
      'local_date',
      'time_zone',
      'created_at',
      'updated_at',
      'deleted_at',
      'deleted_date',
    ],
  },
  warning: {
    name: 'budget_warnings',
    columns: ['id', 'limit_id', 'threshold', 'status', 'reason', 'created_at'],
  },
  bill: {
    name: 'bills',
    columns: [
      'id',
      'terms',
      'payments',
      'made_category',
      'stopped_from',
      'created_at',
      'updated_at',
    ],
    json: ['terms'],
    flags: ['made_category'],
  },
  due: {
    name: 'bill_dues',
    columns: ['id', 'bill_id', 'due_key', 'changes', 'is_skipped', 'created_at', 'updated_at'],
    json: ['changes'],
    flags: ['is_skipped'],
  },
  payment: {
    name: 'bill_payments',
    columns: ['id', 'bill_id', 'due_key', 'record_id', 'total', 'known', 'created_at'],
    json: ['known'],
  },
  routine: {
    name: 'routines',
    columns: ['id', 'type', 'terms', 'time_zone', 'stopped_on', 'created_at', 'updated_at'],
    json: ['terms'],
  },
  routine_period: {
    name: 'routine_periods',
    columns: ['id', 'routine_id', 'period_key', 'is_skipped', 'created_at', 'updated_at'],
    flags: ['is_skipped'],
  },
} as const;

const unlistedIdTypes: readonly SyncedType[] = [
  'limit',
  'move',
  'start_day',
  'refund',
  'warning',
  'bill',
  'due',
  'payment',
  'routine',
  'routine_period',
];

function fromRow(type: SyncedType, row: Row): ItemValues {
  if (type === 'phone' || !unlistedIdTypes.includes(type)) return row;
  const table = tables[type];
  const json: readonly string[] = 'json' in table ? table.json : [];
  const flags: readonly string[] = 'flags' in table ? table.flags : [];
  const { id, ...values } = row;
  const item = Object.fromEntries(
    Object.entries(values).map(([name, value]) => {
      if (json.includes(name)) return [name, JSON.parse(String(value)) as unknown];
      return [name, flags.includes(name) ? value === 1 : value];
    }),
  );
  if (type !== 'due') return item;
  const { changes, ...due } = item;
  return { ...due, ...(changes as ItemValues) };
}

function foldChanges(values: ItemValues): ItemValues {
  const { bill_id, due_key, is_skipped, created_at, updated_at, id, ...changes } = values;
  return { id, bill_id, due_key, changes, is_skipped, created_at, updated_at };
}

function toColumn(value: unknown): SqlValue {
  if (typeof value === 'boolean') return Number(value);
  if (typeof value === 'object' && value !== null) return JSON.stringify(value);
  return (value ?? null) as SqlValue;
}

const readRows = (
  sql: Sql,
  type: Exclude<SyncedType, 'phone'>,
  ids: readonly string[],
  by = 'id',
) =>
  sql.all<Row>(
    `SELECT ${tables[type].columns.join(', ')} FROM ${tables[type].name}
     WHERE ${by} IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(ids)],
  );

const readPhones = (sql: Sql, ids: readonly string[]) =>
  sql.all<Row>(
    `SELECT phone_id AS id, name FROM sync_phones
     WHERE phone_id IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(ids)],
  );

async function readRecords(sql: Sql, ids: readonly string[]): Promise<ItemValues[]> {
  const rows = await readRows(sql, 'record', ids);
  const idsOf = (isTransfer: boolean) =>
    rows.filter(({ type }) => (type === 'transfer') === isTransfer).map(({ id }) => String(id));
  const [transfers, others] = [idsOf(true), idsOf(false)];
  const fees = transfers.length > 0 ? await readRows(sql, 'record', transfers, 'transfer_id') : [];
  const feeOf = new Map(fees.map((fee) => [fee.transfer_id, fee]));
  const allParts =
    others.length > 0
      ? await sql.all<Row>(
          `SELECT record_id, category_id, amount FROM record_parts
           WHERE record_id IN (SELECT value FROM json_each(?)) ORDER BY record_id, position`,
          [JSON.stringify(others)],
        )
      : [];
  const partsOf = groupBy(allParts, ({ record_id: id }) => id);
  return rows.map((row) => {
    if (row.type === 'transfer') return { ...row, fee: feeOf.get(row.id ?? null) ?? null };
    const parts = partsOf.get(row.id ?? null);
    if (!parts) return row;
    return { ...row, parts: parts.map(({ category_id, amount }) => ({ category_id, amount })) };
  });
}

export async function readItems(
  sql: Sql,
  items: readonly ItemRef[],
): Promise<ReadonlyMap<string, ItemValues>> {
  const found = new Map<string, ItemValues>();
  for (const type of new Set(items.map((item) => item.type))) {
    const ids = items.filter((item) => item.type === type).map(({ id }) => id);
    const rows = await readAll(sql, type, ids);
    for (const row of rows) {
      found.set(keyOf({ type, id: String(row.id) }), fromRow(type, row as Row));
    }
  }
  return found;
}

function readAll(sql: Sql, type: SyncedType, ids: readonly string[]) {
  if (type === 'phone') return readPhones(sql, ids);
  return type === 'record' ? readRecords(sql, ids) : readRows(sql, type, ids);
}

export const readItem = async (sql: Sql, item: ItemRef): Promise<ItemValues | null> =>
  (await readItems(sql, [item])).get(keyOf(item)) ?? null;

export interface HistoryRequest {
  readonly item: ItemRef;
  readonly values: ItemValues | null;
  readonly onlyUnsent: boolean;
}

const readLogs = (sql: Sql, requests: readonly HistoryRequest[]) =>
  sql.all<LogRow>(
    `WITH asked AS MATERIALIZED (
       SELECT json_extract(value, '$.type') AS type, json_extract(value, '$.id') AS item_id,
         json_extract(value, '$.most') AS most FROM json_each(?)
     ), found AS (
       SELECT asked.type, item_id, log.id, most FROM asked CROSS JOIN change_log log
         ON log.entity = asked.type AND log.entity_id = item_id
       UNION
       SELECT asked.type, item_id, log.id, most FROM asked CROSS JOIN change_log log
         ON log.entity = 'record'
         AND json_extract(COALESCE(log.value_after, log.value_before), '$.transfer_id') = item_id
         WHERE asked.type = 'record'
     )
     SELECT found.type || '/' || found.item_id AS "key", entry_id, entity_id, changed_at,
       value_before, value_after
     FROM found CROSS JOIN change_log log ON log.id = found.id
     WHERE is_sent <= most ORDER BY changed_at, entry_id`,
    [
      JSON.stringify(
        requests.map(({ item, onlyUnsent }) => ({ ...item, most: onlyUnsent ? 0 : 1 })),
      ),
    ],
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

function toHistory(
  rows: readonly LogRow[],
  { item, values }: Omit<HistoryRequest, 'onlyUnsent'>,
): HistoryPart[] {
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

export async function readHistories(
  sql: Sql,
  requests: readonly HistoryRequest[],
): Promise<ReadonlyMap<string, HistoryPart[]>> {
  const rows = groupBy(await readLogs(sql, requests), ({ key }) => key);
  return new Map(
    requests.map((request) => {
      const key = keyOf(request.item);
      return [key, toHistory(rows.get(key) ?? [], request)];
    }),
  );
}

export const readHistory = async (
  sql: Sql,
  item: ItemRef,
  values: ItemValues | null,
  onlyUnsent: boolean,
): Promise<HistoryPart[]> =>
  (await readHistories(sql, [{ item, values, onlyUnsent }])).get(keyOf(item)) ?? [];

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
    columns.map((column) => toColumn(values[column])),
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
  if (type === 'due') return writeRow(sql, type, foldChanges({ ...values, id }));
  if (unlistedIdTypes.includes(type)) return writeRow(sql, type, { ...values, id });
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
  if (item.type === 'record') {
    await sql.run('DELETE FROM bill_payments WHERE record_id = ?', [item.id]);
  }
  await sql.run(`DELETE FROM ${tables[item.type].name} WHERE id = ?`, [item.id]);
}

export interface PresentNeeds {
  readonly wallets: ReadonlySet<unknown>;
  readonly categories: ReadonlySet<unknown>;
  readonly records: ReadonlySet<unknown>;
  readonly limits: ReadonlySet<unknown>;
  readonly bills: ReadonlySet<unknown>;
  readonly routines: ReadonlySet<unknown>;
}

export async function readNeeds(sql: Sql): Promise<PresentNeeds> {
  const idsOf = async (
    table: 'wallets' | 'categories' | 'records' | 'limits' | 'bills' | 'routines',
  ) => new Set((await sql.all<{ id: string }>(`SELECT id FROM ${table}`)).map(({ id }) => id));
  return {
    wallets: await idsOf('wallets'),
    categories: await idsOf('categories'),
    records: await idsOf('records'),
    limits: await idsOf('limits'),
    bills: await idsOf('bills'),
    routines: await idsOf('routines'),
  };
}

export function hasEachNeed(values: ItemValues, present: PresentNeeds): boolean {
  const parts = (values.parts ?? []) as readonly ItemValues[];
  const fee = (values.fee ?? {}) as ItemValues;
  const terms = (values.terms ?? []) as readonly ItemValues[];
  const wallets = [
    values.wallet_id,
    values.destination_wallet_id,
    fee.wallet_id,
    ...terms.flatMap(({ wallet_id: from, to_wallet_id: to }) => [from, to]),
  ];
  const categories = [values, fee, ...parts, ...terms].map(({ category_id: id }) => id);
  const isPresent = (ids: readonly unknown[], known: ReadonlySet<unknown>) =>
    ids.every((id) => typeof id !== 'string' || known.has(id));
  return (
    isPresent(wallets, present.wallets) &&
    isPresent(categories, present.categories) &&
    isPresent([values.expense_id, values.record_id], present.records) &&
    isPresent([values.bill_id], present.bills) &&
    isPresent([values.routine_id], present.routines) &&
    isPresent([values.source_id, values.target_id], present.limits)
  );
}
