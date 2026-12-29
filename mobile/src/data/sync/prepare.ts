import type { DataContext } from '@/data/context';
import type { Content } from '@/data/crypto/content';
import { MAX_REMOVES } from '@/data/crypto/header';
import { fitsInChange } from '@/data/crypto/send';
import type { Sql } from '@/data/database/types';
import { parentsOfEdit } from '@/domain/sync/versions';
import { comparisonKey, type ItemValues } from '@/domain/sync/values';
import { deleteHistory, readHistory, readItem, type ItemContent } from './items';
import type { ItemRef } from './outbox';
import { saveProblem } from './problems';
import { requireState, updateState } from './syncState';
import { allRemovals, closeByRemoval, readVersions, saveVersion } from './versionRows';

type Preparing = Pick<DataContext, 'now' | 'newId'>;

interface NewSent {
  readonly type: ItemRef['type'] | 'note';
  readonly id: string;
  readonly change: string;
  readonly removes?: readonly string[];
  readonly content: object;
}

const removeFromQueue = (sql: Sql, { type, id }: ItemRef) =>
  sql.run('DELETE FROM sync_outbox WHERE type = ? AND item_id = ?', [type, id]);

async function addSent(sql: Sql, { type, id, change, removes = [], content }: NewSent) {
  const { next_number: number } = await requireState(sql);
  await sql.run(
    `INSERT INTO sync_sent (number, change_id, type, item_id, removes, state, content)
     VALUES (?, ?, ?, ?, ?, 'ready', ?)`,
    [number, change, type, id, JSON.stringify(removes), JSON.stringify(content)],
  );
  await updateState(sql, { next_number: number + 1 });
  return number;
}

export async function prepareItem(sql: Sql, context: Preparing, item: ItemRef): Promise<void> {
  const queued = await sql.first<{ is_complete: number; is_too_large: number }>(
    'SELECT is_complete, is_too_large FROM sync_outbox WHERE type = ? AND item_id = ?',
    [item.type, item.id],
  );
  if (!queued || queued.is_too_large) return;
  const values = await readItem(sql, item);
  if (values) await prepareValues(sql, context, item, values, queued.is_complete === 1);
  else await prepareRemoval(sql, context, item);
}

async function prepareValues(
  sql: Sql,
  context: Preparing,
  item: ItemRef,
  values: ItemValues,
  isAsked: boolean,
) {
  const { versions, resolution } = await readVersions(sql, item);
  const { shown, open, state, isQuestion } = resolution;
  const isComplete = isAsked || state === 'gone';
  const history = await readHistory(sql, item, values, !isComplete);
  const isKnown = shown?.key === comparisonKey(item.type, values);
  if (isKnown && !isComplete && history.length === 0) return removeFromQueue(sql, item);
  const parents = new Set(isQuestion ? parentsOfEdit(resolution) : open.map(({ id }) => id));
  if (isComplete && !isQuestion) allRemovals(versions).forEach((id) => parents.add(id));
  await addVersion(sql, context, item, { values, history }, [...parents]);
}

export async function addVersion(
  sql: Sql,
  context: Preparing,
  item: ItemRef,
  { values, history }: ItemContent,
  parents: readonly string[],
): Promise<void> {
  const change = context.newId();
  const { phone_id: phone } = await requireState(sql);
  const content = {
    type: item.type,
    id: item.id,
    parents,
    seen: await readSeen(sql),
    values,
    history,
  };
  if (!fitsInChange(content as Content)) {
    await sql.run('UPDATE sync_outbox SET is_too_large = 1 WHERE type = ? AND item_id = ?', [
      item.type,
      item.id,
    ]);
    await saveProblem(sql, context, {
      id: `item:${item.type}/${item.id}`,
      kind: 'too_large',
      item,
    });
    return;
  }
  const number = await addSent(sql, { type: item.type, id: item.id, change, content });
  await saveVersion(sql, {
    id: change,
    item,
    phone,
    number,
    place: null,
    parents,
    values,
    history,
  });
  await sql.run(
    `UPDATE change_log SET is_sent = 1
     WHERE entry_id IN (SELECT json_extract(value, '$.entry_id') FROM json_each(?))`,
    [JSON.stringify(history.map(({ entry_id }) => ({ entry_id })))],
  );
  await sql.run('DELETE FROM sync_problems WHERE id = ?', [`item:${item.type}/${item.id}`]);
  await removeFromQueue(sql, item);
}

async function prepareRemoval(sql: Sql, context: Preparing, item: ItemRef) {
  const { versions, removed, resolution } = await readVersions(sql, item);
  const known = versions.filter(({ kind }) => kind !== 'removed');
  const removals = new Set(allRemovals(versions));
  const ids = new Set(known.flatMap(({ id, parents }) => [id, ...parents]));
  const left = [...ids].filter((id) => !removed.has(id) && !removals.has(id));
  await deleteHistory(sql, item);
  if (left.length === 0) return removeFromQueue(sql, item);
  const removes = left.slice(0, MAX_REMOVES);
  const parents = resolution.open.filter(({ kind }) => kind === 'deleted').map(({ id }) => id);
  const change = context.newId();
  const { phone_id: phone } = await requireState(sql);
  const empty = { values: null, history: [] };
  const content = { type: item.type, id: item.id, parents, seen: await readSeen(sql), ...empty };
  const number = await addSent(sql, { type: item.type, id: item.id, change, removes, content });
  await saveVersion(sql, { id: change, item, phone, number, place: null, parents, ...empty });
  await closeByRemoval(sql, { id: change, phone, removes });
  if (left.length === removes.length) await removeFromQueue(sql, item);
}

export interface ChainPoint {
  readonly phone: string;
  readonly number: number;
  readonly hash: string;
}

export async function addNote(
  sql: Sql,
  context: Preparing,
  { closes = [], ends = [] }: { closes?: readonly string[]; ends?: readonly ChainPoint[] },
): Promise<void> {
  const id = context.newId();
  const { phone_id: phone } = await requireState(sql);
  const content = { type: 'note', id, parents: [], seen: await readSeen(sql), closes, ends };
  await addSent(sql, { type: 'note', id, change: id, content });
  await saveNote(sql, { id, phone, closes, ends });
}

export async function saveNote(
  sql: Sql,
  note: {
    id: string;
    phone: string;
    closes: readonly string[];
    ends: readonly ChainPoint[];
  },
): Promise<void> {
  await sql.run(
    `INSERT OR IGNORE INTO sync_closed (change_id, closed_by, kind, phone_id)
     SELECT value, ?, 'note', ? FROM json_each(?)`,
    [note.id, note.phone, JSON.stringify(note.closes)],
  );
  for (const { phone, number, hash } of note.ends) {
    await sql.run(
      `INSERT OR IGNORE INTO sync_ends (phone_id, number, hash, closed_by, source_id)
       VALUES (?, ?, ?, ?, ?)`,
      [phone, number, hash, note.id, note.phone],
    );
  }
}

const readSeen = (sql: Sql) =>
  sql.all<{ phone: string; number: number }>(
    `SELECT phone_id AS phone, max(number) AS number FROM sync_chain
     GROUP BY phone_id ORDER BY phone_id`,
  );
