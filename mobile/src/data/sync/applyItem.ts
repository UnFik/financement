import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { recountRefunds } from '@/data/records/refundRows';
import { isSameValue, type ItemValues } from '@/domain/sync/values';
import { mustSendComplete } from '@/domain/sync/versions';
import {
  deleteItem,
  hasEachNeed,
  readItem,
  readItems,
  readNeeds,
  writeHistory,
  writeItem,
  type HistoryPart,
  type PresentNeeds,
} from './items';
import { keyOf, queueItem, type ItemRef } from './outbox';
import { saveProblem } from './problems';
import { requireState } from './syncState';
import { forgetReplaced, readAllVersions, type KnownVersions } from './versionRows';

const applyOrder = [
  'phone',
  'wallet',
  'category',
  'favorite',
  'bill',
  'due',
  'record',
  'payment',
  'refund',
  'start_day',
  'limit',
  'move',
  'warning',
  'routine',
  'routine_period',
];

const needingTypes: readonly string[] = [
  'bill',
  'due',
  'record',
  'payment',
  'refund',
  'limit',
  'move',
  'routine',
  'routine_period',
];

const countingTypes: readonly string[] = ['bill', 'due', 'record', 'payment', 'refund'];

export const inApplyOrder = (first: ItemRef, second: ItemRef) =>
  applyOrder.indexOf(first.type) - applyOrder.indexOf(second.type);

const askedKeys =
  "SELECT json_extract(value, '$.type'), json_extract(value, '$.id') FROM json_each(?)";

async function putInInbox(sql: Sql, items: readonly ItemRef[]) {
  if (items.length === 0) return;
  await sql.run(`INSERT OR IGNORE INTO sync_inbox (type, item_id) ${askedKeys}`, [
    JSON.stringify(items),
  ]);
}

async function removeFromInbox(sql: Sql, items: readonly ItemRef[]) {
  if (items.length === 0) return;
  await sql.run(`DELETE FROM sync_inbox WHERE (type, item_id) IN (${askedKeys})`, [
    JSON.stringify(items),
  ]);
}

type ApplyContext = Pick<DataContext, 'now'>;

export const applyItem = (sql: Sql, context: ApplyContext, item: ItemRef): Promise<void> =>
  applyItems(sql, context, [item]);

export async function applyItems(
  sql: Sql,
  context: ApplyContext,
  items: readonly ItemRef[],
): Promise<void> {
  if (items.length === 0) return;
  const { is_joined: isJoined, phone_id: phone } = await requireState(sql);
  const others = items.filter(({ type, id }) => type !== 'phone' || id !== phone);
  const early = isJoined === 1 ? [] : others.filter(({ type }) => type !== 'phone');
  const later = [...early, ...(await readWaiting(sql, others))];
  await putInInbox(sql, later);
  const left = new Set(later.map(keyOf));
  const ready = others.filter((item) => !left.has(keyOf(item)));
  if (ready.length === 0) return;
  const versions = await readAllVersions(sql, ready);
  const equal = await readEqual(sql, ready, versions);
  const applied: ItemRef[] = [];
  let needs: PresentNeeds | null = null;
  let neededFor = '';
  const isRemovedRefund = (item: ItemRef) =>
    item.type === 'refund' && versions.get(keyOf(item))?.resolution.state === 'gone';
  const ordered = [
    ...ready.filter(isRemovedRefund),
    ...ready.filter((item) => !isRemovedRefund(item)),
  ];
  for (const item of ordered) {
    const known = versions.get(keyOf(item));
    if (!known) continue;
    if (equal.has(keyOf(item))) {
      await forgetReplaced(sql, known);
      applied.push(item);
    } else {
      equal.clear();
      if (needingTypes.includes(item.type) && neededFor !== item.type) {
        needs = await readNeeds(sql);
        neededFor = item.type;
      }
      if (!(await writeOne(sql, context, item, known, needs))) continue;
    }
    if (mustSendComplete(known.versions, known.removed, phone)) {
      await queueItem(sql, context, item, true);
    }
  }
  await removeFromInbox(sql, applied);
  if (ready.some(({ type }) => countingTypes.includes(type))) await recountRefunds(sql);
}

const readWaiting = (sql: Sql, items: readonly ItemRef[]) =>
  sql.all<ItemRef>(
    `SELECT type, item_id AS id FROM sync_outbox
     WHERE is_complete = 0 AND (type, item_id) IN (${askedKeys})`,
    [JSON.stringify(items)],
  );

async function readEqual(
  sql: Sql,
  items: readonly ItemRef[],
  versions: ReadonlyMap<string, KnownVersions>,
): Promise<Set<string>> {
  const present = await readItems(sql, items);
  const equal = items.flatMap((item) => {
    const known = versions.get(keyOf(item));
    const values = present.get(keyOf(item));
    const shown = known?.resolution.shown;
    if (!known || !values || !shown || known.resolution.state === 'gone') return [];
    const content = known.contents.get(shown.id)?.values;
    if (!content || !isSameValue(content, values)) return [];
    if (item.type === 'favorite' && lastUseOf(content, values, known) !== values.last_used_at) {
      return [];
    }
    return [{ item, history: known.versions.flatMap(({ id }) => entriesOf(known, id)) }];
  });
  if (equal.length === 0) return new Set();
  const rows = await sql.all<{ id: string }>(
    `SELECT entry_id AS id FROM change_log
     WHERE is_sent = 1 AND entry_id IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(equal.flatMap(({ history }) => history))],
  );
  const sent = new Set<unknown>(rows.map(({ id }) => id));
  return new Set(
    equal
      .filter(({ history }) => history.every((entry) => sent.has(entry)))
      .map(({ item }) => keyOf(item)),
  );
}

const entriesOf = ({ contents }: KnownVersions, id: string): unknown[] =>
  (contents.get(id)?.history ?? []).map((part: HistoryPart | null) => part?.entry_id ?? null);

async function writeOne(
  sql: Sql,
  context: ApplyContext,
  item: ItemRef,
  known: KnownVersions,
  needs: PresentNeeds | null,
): Promise<boolean> {
  await sql.run('SAVEPOINT one_item');
  try {
    if (await writeShown(sql, item, known, needs)) {
      await removeFromInbox(sql, [item]);
      await forgetReplaced(sql, known);
    } else {
      await putInInbox(sql, [item]);
    }
    await sql.run('RELEASE one_item');
    return true;
  } catch {
    await sql.run('ROLLBACK TO one_item');
    await sql.run('RELEASE one_item');
    await saveProblem(sql, context, {
      id: `item:${keyOf(item)}`,
      kind: 'damaged',
      phone: known.resolution.shown?.phone,
      item,
    });
    return false;
  }
}

async function writeShown(
  sql: Sql,
  item: ItemRef,
  known: KnownVersions,
  needs: PresentNeeds | null,
): Promise<boolean> {
  const { state, shown } = known.resolution;
  if (state === 'gone') {
    await deleteItem(sql, item);
    await sql.run('DELETE FROM sync_outbox WHERE type = ? AND item_id = ?', [item.type, item.id]);
    return true;
  }
  const content = shown && known.contents.get(shown.id);
  if (!content?.values) return true;
  if (needs && !hasEachNeed(content.values, needs)) return false;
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
  known: KnownVersions,
): Promise<ItemValues> {
  if (item.type !== 'favorite') return values;
  return { ...values, last_used_at: lastUseOf(values, await readItem(sql, item), known) };
}

function lastUseOf(
  values: ItemValues,
  present: ItemValues | null,
  { resolution, contents }: KnownVersions,
): number {
  const uses = [values, present, ...resolution.open.map(({ id }) => contents.get(id)?.values)]
    .map((version) => version?.last_used_at)
    .filter((time) => typeof time === 'number');
  return Math.max(...uses);
}
