import type { DataContext } from '@/data/context';
import type { Content } from '@/data/crypto/content';
import { MAX_REMOVES } from '@/data/crypto/header';
import { fitsInChange } from '@/data/crypto/send';
import type { Sql } from '@/data/database/types';
import { parentsOfEdit } from '@/domain/sync/versions';
import { comparisonKey } from '@/domain/sync/values';
import {
  deleteHistory,
  readHistories,
  readItems,
  type HistoryPart,
  type HistoryRequest,
  type ItemContent,
} from './items';
import { keyOf, type ItemRef } from './outbox';
import { saveProblem } from './problems';
import { requireState, updateState } from './syncState';
import {
  allRemovals,
  closeByRemoval,
  readAllVersions,
  saveVersion,
  type KnownVersions,
} from './versionRows';

type Preparing = Pick<DataContext, 'now' | 'newId'>;

interface NewSent {
  readonly type: ItemRef['type'] | 'note';
  readonly id: string;
  readonly change: string;
  readonly removes?: readonly string[];
  readonly content: object;
}

interface SendStart {
  readonly phone: string;
  readonly seen: readonly { phone: string; number: number }[];
}

class Preparation {
  private start: SendStart | null = null;
  private next: number | null = null;
  private readonly entries: string[] = [];
  private readonly sent: ItemRef[] = [];
  private readonly finished: ItemRef[] = [];

  constructor(private readonly sql: Sql) {}

  async readStart(): Promise<SendStart> {
    if (this.start) return this.start;
    const { phone_id: phone, next_number: next } = await requireState(this.sql);
    this.next = next;
    this.start = { phone, seen: await readSeen(this.sql) };
    return this.start;
  }

  async addSent({ type, id, change, removes = [], content }: NewSent): Promise<number> {
    await this.readStart();
    const number = this.next ?? 1;
    this.next = number + 1;
    await this.sql.run(
      `INSERT INTO sync_sent (number, change_id, type, item_id, removes, state, content)
       VALUES (?, ?, ?, ?, ?, 'ready', ?)`,
      [number, change, type, id, JSON.stringify(removes), JSON.stringify(content)],
    );
    return number;
  }

  markSent(item: ItemRef, history: readonly HistoryPart[]) {
    this.sent.push(item);
    this.finished.push(item);
    this.entries.push(...history.map(({ entry_id: id }) => id));
  }

  markFinished(item: ItemRef) {
    this.finished.push(item);
  }

  async save(): Promise<void> {
    const { sql } = this;
    if (this.next !== null) await updateState(sql, { next_number: this.next });
    if (this.entries.length > 0) {
      await sql.run(
        `UPDATE change_log SET is_sent = 1 WHERE entry_id IN (SELECT value FROM json_each(?))`,
        [JSON.stringify(this.entries)],
      );
    }
    if (this.sent.length > 0) {
      await sql.run('DELETE FROM sync_problems WHERE id IN (SELECT value FROM json_each(?))', [
        JSON.stringify(this.sent.map((item) => `item:${keyOf(item)}`)),
      ]);
    }
    if (this.finished.length > 0) {
      await sql.run(
        `DELETE FROM sync_outbox WHERE (type, item_id) IN (
           SELECT json_extract(value, '$.type'), json_extract(value, '$.id') FROM json_each(?)
         )`,
        [JSON.stringify(this.finished)],
      );
    }
  }
}

export const prepareItem = (sql: Sql, context: Preparing, item: ItemRef): Promise<void> =>
  prepareItems(sql, context, [item]);

export async function prepareItems(
  sql: Sql,
  context: Preparing,
  items: readonly ItemRef[],
): Promise<void> {
  if (items.length === 0) return;
  const asked = await readAsked(sql, items);
  const queued = items.filter((item) => asked.has(keyOf(item)));
  if (queued.length === 0) return;
  const present = await readItems(sql, queued);
  const versions = await readAllVersions(sql, queued);
  const waiting = queued.flatMap((item): Waiting[] => {
    const known = versions.get(keyOf(item));
    if (!known) return [];
    const values = present.get(keyOf(item)) ?? null;
    const isComplete = asked.get(keyOf(item)) === true || known.resolution.state === 'gone';
    return [{ item, values, known, isComplete, onlyUnsent: !isComplete }];
  });
  const histories = await readHistories(
    sql,
    waiting.filter(({ values }) => values !== null),
  );
  const preparation = new Preparation(sql);
  for (const one of waiting) {
    const { values } = one;
    if (values) {
      const history = histories.get(keyOf(one.item)) ?? [];
      await prepareValues(sql, context, preparation, one, { values, history });
    } else await prepareRemoval(sql, context, preparation, one);
  }
  await preparation.save();
}

async function readAsked(sql: Sql, items: readonly ItemRef[]) {
  const rows = await sql.all<ItemRef & { is_complete: number }>(
    `SELECT type, item_id AS id, is_complete FROM sync_outbox
     WHERE is_too_large = 0 AND (type, item_id) IN (
       SELECT json_extract(value, '$.type'), json_extract(value, '$.id') FROM json_each(?)
     )`,
    [JSON.stringify(items)],
  );
  return new Map(rows.map((row) => [keyOf(row), row.is_complete === 1]));
}

interface Waiting extends HistoryRequest {
  readonly known: KnownVersions;
  readonly isComplete: boolean;
}

async function prepareValues(
  sql: Sql,
  context: Preparing,
  preparation: Preparation,
  { item, known: { versions, resolution }, isComplete }: Waiting,
  content: ItemContent,
) {
  const { shown, open, isQuestion } = resolution;
  const isKnown = shown?.key === comparisonKey(item.type, content.values);
  if (isKnown && !isComplete && content.history.length === 0) return preparation.markFinished(item);
  const parents = new Set(isQuestion ? parentsOfEdit(resolution) : open.map(({ id }) => id));
  if (isComplete && !isQuestion) allRemovals(versions).forEach((id) => parents.add(id));
  await addPrepared(sql, context, preparation, item, content, [...parents]);
}

export async function addVersion(
  sql: Sql,
  context: Preparing,
  item: ItemRef,
  content: ItemContent,
  parents: readonly string[],
): Promise<void> {
  const preparation = new Preparation(sql);
  await addPrepared(sql, context, preparation, item, content, parents);
  await preparation.save();
}

async function addPrepared(
  sql: Sql,
  context: Preparing,
  preparation: Preparation,
  item: ItemRef,
  { values, history }: ItemContent,
  parents: readonly string[],
): Promise<void> {
  const change = context.newId();
  const { phone, seen } = await preparation.readStart();
  const content = { type: item.type, id: item.id, parents, seen, values, history };
  if (!fitsInChange(content as Content)) {
    await sql.run('UPDATE sync_outbox SET is_too_large = 1 WHERE type = ? AND item_id = ?', [
      item.type,
      item.id,
    ]);
    await saveProblem(sql, context, { id: `item:${keyOf(item)}`, kind: 'too_large', item });
    return;
  }
  const number = await preparation.addSent({ type: item.type, id: item.id, change, content });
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
  preparation.markSent(item, history);
}

async function prepareRemoval(
  sql: Sql,
  context: Preparing,
  preparation: Preparation,
  { item, known: { versions, removed, resolution } }: Waiting,
) {
  const known = versions.filter(({ kind }) => kind !== 'removed');
  const removals = new Set(allRemovals(versions));
  const ids = new Set(known.flatMap(({ id, parents }) => [id, ...parents]));
  const left = [...ids].filter((id) => !removed.has(id) && !removals.has(id));
  await deleteHistory(sql, item);
  if (left.length === 0) return preparation.markFinished(item);
  const removes = left.slice(0, MAX_REMOVES);
  const parents = resolution.open.filter(({ kind }) => kind === 'deleted').map(({ id }) => id);
  const change = context.newId();
  const { phone, seen } = await preparation.readStart();
  const empty = { values: null, history: [] };
  const content = { type: item.type, id: item.id, parents, seen, ...empty };
  const number = await preparation.addSent({
    type: item.type,
    id: item.id,
    change,
    removes,
    content,
  });
  await saveVersion(sql, { id: change, item, phone, number, place: null, parents, ...empty });
  await closeByRemoval(sql, { id: change, phone, removes });
  if (left.length === removes.length) preparation.markFinished(item);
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
  const preparation = new Preparation(sql);
  const { phone, seen } = await preparation.readStart();
  const content = { type: 'note', id, parents: [], seen, closes, ends };
  await preparation.addSent({ type: 'note', id, change: id, content });
  await preparation.save();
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
