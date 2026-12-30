import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';

export type SyncedType =
  | 'wallet'
  | 'category'
  | 'record'
  | 'favorite'
  | 'phone'
  | 'limit'
  | 'move'
  | 'start_day'
  | 'refund'
  | 'warning'
  | 'bill'
  | 'due'
  | 'payment'
  | 'routine'
  | 'routine_period';

export interface ItemRef {
  readonly type: SyncedType;
  readonly id: string;
}

export const keyOf = ({ type, id }: ItemRef) => `${type}/${id}`;

const GROUP_SIZE = 100;

export const inGroups = <Item>(items: readonly Item[]): Item[][] =>
  Array.from({ length: Math.ceil(items.length / GROUP_SIZE) }, (_, index) =>
    items.slice(index * GROUP_SIZE, (index + 1) * GROUP_SIZE),
  );

export async function queueItem(
  sql: Sql,
  { now }: Pick<DataContext, 'now'>,
  { type, id }: ItemRef,
  isComplete = false,
): Promise<void> {
  await sql.run(
    `INSERT INTO sync_outbox (type, item_id, queued_at, is_complete)
     SELECT ?, ?, ?, ? FROM sync_state WHERE is_joined = 1
     ON CONFLICT (type, item_id) DO UPDATE SET
       is_complete = max(is_complete, excluded.is_complete), is_too_large = 0`,
    [type, id, now(), Number(isComplete)],
  );
}

export async function hasUnsentWarning(sql: Sql): Promise<boolean> {
  const row = await sql.first(
    `SELECT 1 FROM sync_outbox WHERE type = 'warning'
     UNION ALL SELECT 1 FROM sync_sent WHERE state <> 'confirmed' AND type = 'warning'`,
  );
  return row !== null;
}

export async function countUnsent(sql: Sql): Promise<number> {
  const row = await sql.first<{ total: number }>(
    `SELECT count(*) AS total FROM (
       SELECT type, item_id FROM sync_outbox WHERE type NOT IN ('phone', 'warning')
       UNION
       SELECT type, item_id FROM sync_sent
       WHERE state <> 'confirmed' AND type NOT IN ('phone', 'note', 'warning')
     )`,
  );
  return row?.total ?? 0;
}
