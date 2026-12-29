import type { Sql } from '@/data/database/types';
import { resolveVersions, type Resolution, type Version } from '@/domain/sync/versions';
import { comparisonKey, type ItemValues } from '@/domain/sync/values';
import { groupBy } from './groupBy';
import type { ItemContent } from './items';
import { keyOf, type ItemRef } from './outbox';

interface VersionRow {
  change_id: string;
  phone_id: string;
  number: number;
  place: number | null;
  parents: string;
  kind: Version['kind'];
  is_only_use: number;
  content: string | null;
}

export interface KnownVersions {
  readonly versions: readonly Version[];
  readonly removed: ReadonlySet<string>;
  readonly contents: ReadonlyMap<string, ItemContent>;
  readonly resolution: Resolution;
}

export interface NewVersion extends ItemContent {
  readonly id: string;
  readonly item: ItemRef;
  readonly phone: string;
  readonly number: number;
  readonly place: number | null;
  readonly parents: readonly string[];
}

const askedItems = `json_each(?) AS asked CROSS JOIN sync_versions AS version
  ON version.type = json_extract(asked.value, '$.type')
  AND version.item_id = json_extract(asked.value, '$.id')`;

export async function readAllVersions(
  sql: Sql,
  items: readonly ItemRef[],
): Promise<ReadonlyMap<string, KnownVersions>> {
  const asked = JSON.stringify(items);
  const rows = await sql.all<VersionRow & { type: ItemRef['type']; item_id: string }>(
    `SELECT version.* FROM ${askedItems} ORDER BY version.rowid`,
    [asked],
  );
  const closed = await sql.all<{ change_id: string }>(
    `SELECT DISTINCT version.change_id FROM ${askedItems}
     WHERE EXISTS (SELECT 1 FROM sync_closed
       WHERE kind = 'removal' AND sync_closed.change_id = version.change_id)`,
    [asked],
  );
  const removed = new Set(closed.map(({ change_id }) => change_id));
  const byItem = groupBy(rows, ({ type, item_id: id }) => keyOf({ type, id }));
  return new Map(
    items.map((item) => {
      const key = keyOf(item);
      return [key, toKnown(item, byItem.get(key) ?? [], removed)];
    }),
  );
}

export async function readVersions(sql: Sql, item: ItemRef): Promise<KnownVersions> {
  return (await readAllVersions(sql, [item])).get(keyOf(item)) ?? toKnown(item, [], new Set());
}

function toKnown(
  { type }: ItemRef,
  rows: readonly VersionRow[],
  allRemoved: ReadonlySet<string>,
): KnownVersions {
  const contents = new Map<string, ItemContent>();
  const versions = rows.map((row): Version => {
    const content = row.content === null ? null : (JSON.parse(row.content) as ItemContent);
    if (content) contents.set(row.change_id, content);
    return {
      id: row.change_id,
      phone: row.phone_id,
      place: row.place,
      number: row.number,
      parents: JSON.parse(row.parents) as string[],
      kind: row.kind,
      isOnlyUse: row.is_only_use === 1,
      key: content ? comparisonKey(type, content.values) : row.kind,
    };
  });
  const removed = new Set(versions.map(({ id }) => id).filter((id) => allRemoved.has(id)));
  return { versions, removed, contents, resolution: resolveVersions(versions, removed) };
}

export async function savePlaces(
  sql: Sql,
  places: ReadonlyMap<string, number | null>,
): Promise<void> {
  await sql.run(
    `UPDATE sync_versions SET place = json_extract(placed.value, '$[1]')
     FROM json_each(?) AS placed WHERE change_id = json_extract(placed.value, '$[0]')`,
    [JSON.stringify([...places])],
  );
}

function kindOf(values: ItemValues | null): Version['kind'] {
  if (!values) return 'removed';
  return typeof values.deleted_at === 'number' ? 'deleted' : 'kept';
}

function isOnlyUse(type: string, { values, history }: ItemContent) {
  if (type !== 'favorite' || !values || history.length === 0) return false;
  const key = comparisonKey(type, values);
  return history.every(({ before }) => before !== null && comparisonKey(type, before) === key);
}

export async function saveVersion(sql: Sql, version: NewVersion): Promise<void> {
  const { id, item, phone, number, place, parents, values, history } = version;
  await sql.run(
    `INSERT INTO sync_versions
       (change_id, type, item_id, phone_id, number, place, parents, kind, is_only_use, content)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (change_id) DO UPDATE SET place = excluded.place`,
    [
      id,
      item.type,
      item.id,
      phone,
      number,
      place,
      JSON.stringify(parents),
      kindOf(values),
      Number(isOnlyUse(item.type, version)),
      JSON.stringify({ values, history }),
    ],
  );
}

export async function closeByRemoval(
  sql: Sql,
  removal: { id: string; phone: string; removes: readonly string[] },
): Promise<void> {
  if (removal.removes.length === 0) return;
  const removes = JSON.stringify(removal.removes);
  await sql.run(
    `INSERT OR IGNORE INTO sync_closed (change_id, closed_by, kind, phone_id)
     SELECT value, ?, 'removal', ? FROM json_each(?)`,
    [removal.id, removal.phone, removes],
  );
  await sql.run(
    `UPDATE sync_versions SET content = NULL
     WHERE kind <> 'removed' AND change_id IN (SELECT value FROM json_each(?))`,
    [removes],
  );
  await sql.run(
    `UPDATE sync_sent SET box = ''
     WHERE state = 'confirmed' AND change_id IN (SELECT value FROM json_each(?))`,
    [removes],
  );
}

export async function forgetReplaced(sql: Sql, { versions, contents, resolution }: KnownVersions) {
  const open = new Set(resolution.open.map(({ id }) => id));
  const replaced = versions.filter(({ id, kind }) => {
    return contents.has(id) && kind !== 'removed' && !open.has(id);
  });
  if (replaced.length === 0) return;
  await sql.run(
    `UPDATE sync_versions SET content = NULL
     WHERE change_id IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(replaced.map(({ id }) => id))],
  );
}

export const allRemovals = (versions: readonly Version[]) =>
  versions.filter(({ kind }) => kind === 'removed').map(({ id }) => id);
