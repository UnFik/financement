import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { deleteItem } from './items';
import { queueItem, type ItemRef } from './outbox';
import { prepareItem } from './prepare';
import { readVersions } from './versionRows';

export async function findRemovable<Row extends { readonly id: string }>(
  sql: Sql,
  type: ItemRef['type'],
  rows: readonly Row[],
): Promise<Row[]> {
  const found: Row[] = [];
  for (const row of rows) {
    const waiting = await sql.first('SELECT 1 FROM sync_inbox WHERE type = ? AND item_id = ?', [
      type,
      row.id,
    ]);
    if (waiting) continue;
    const { resolution } = await readVersions(sql, { type, id: row.id });
    if (!resolution.isQuestion) found.push(row);
  }
  return found;
}

export async function removeItem(
  sql: Sql,
  context: Pick<DataContext, 'now' | 'newId'>,
  item: ItemRef,
): Promise<void> {
  await deleteItem(sql, item);
  await queueItem(sql, context, item);
  await prepareItem(sql, context, item);
}
