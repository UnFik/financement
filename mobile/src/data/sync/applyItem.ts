import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { ItemValues } from '@/domain/sync/values';
import { mustSendComplete } from '@/domain/sync/versions';
import { deleteItem, hasEachNeed, readItem, writeHistory, writeItem } from './items';
import { queueItem, type ItemRef } from './outbox';
import { saveProblem } from './problems';
import { requireState } from './syncState';
import { forgetReplaced, readVersions, type KnownVersions } from './versionRows';

const applyOrder = ['phone', 'wallet', 'category', 'favorite', 'record'];

export const inApplyOrder = (first: ItemRef, second: ItemRef) =>
  applyOrder.indexOf(first.type) - applyOrder.indexOf(second.type);

const putInInbox = (sql: Sql, { type, id }: ItemRef) =>
  sql.run('INSERT OR IGNORE INTO sync_inbox (type, item_id) VALUES (?, ?)', [type, id]);

export async function applyItem(
  sql: Sql,
  context: Pick<DataContext, 'now'>,
  item: ItemRef,
): Promise<void> {
  const { is_joined: isJoined, phone_id: phone } = await requireState(sql);
  if (item.type === 'phone' && item.id === phone) return;
  if (!isJoined && item.type !== 'phone') {
    await putInInbox(sql, item);
    return;
  }
  const waiting = await sql.first(
    'SELECT 1 FROM sync_outbox WHERE type = ? AND item_id = ? AND is_complete = 0',
    [item.type, item.id],
  );
  if (waiting) {
    await putInInbox(sql, item);
    return;
  }
  const known = await readVersions(sql, item);
  await sql.run('SAVEPOINT one_item');
  try {
    if (await writeShown(sql, item, known)) {
      await sql.run('DELETE FROM sync_inbox WHERE type = ? AND item_id = ?', [item.type, item.id]);
      await forgetReplaced(sql, known);
    } else {
      await putInInbox(sql, item);
    }
    await sql.run('RELEASE one_item');
  } catch {
    await sql.run('ROLLBACK TO one_item');
    await sql.run('RELEASE one_item');
    await saveProblem(sql, context, {
      id: `item:${item.type}/${item.id}`,
      kind: 'damaged',
      phone: known.resolution.shown?.phone,
      item,
    });
    return;
  }
  if (mustSendComplete(known.versions, known.removed, phone)) {
    await queueItem(sql, context, item, true);
  }
}

async function writeShown(sql: Sql, item: ItemRef, known: KnownVersions): Promise<boolean> {
  const { state, shown } = known.resolution;
  if (state === 'gone') {
    await deleteItem(sql, item);
    await sql.run('DELETE FROM sync_outbox WHERE type = ? AND item_id = ?', [item.type, item.id]);
    return true;
  }
  const content = shown && known.contents.get(shown.id);
  if (!content?.values) return true;
  if (!(await hasEachNeed(sql, item, content.values))) return false;
  await writeItem(sql, item, await withLastUse(sql, item, content.values, known));
  for (const { id } of known.versions) {
    const version = known.contents.get(id);
    if (version) await writeHistory(sql, item, version);
  }
  return true;
}

async function withLastUse(
  sql: Sql,
  item: ItemRef,
  values: ItemValues,
  { resolution, contents }: KnownVersions,
): Promise<ItemValues> {
  if (item.type !== 'favorite') return values;
  const present = await readItem(sql, item);
  const uses = [values, present, ...resolution.open.map(({ id }) => contents.get(id)?.values)]
    .map((version) => version?.last_used_at)
    .filter((time) => typeof time === 'number');
  return { ...values, last_used_at: Math.max(...uses) };
}
