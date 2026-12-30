import type { Bytes } from '@/data/crypto/bytes';
import { hasPhone } from '@/data/crypto/checkpoints';
import { decodeHeader } from '@/data/crypto/header';
import {
  receiveChanges,
  type ChainLink,
  type KnownChanges,
  type ReceivedChange,
  type WantedChanges,
} from '@/data/crypto/receive';
import type { Send } from '@/data/crypto/send';
import type { Sql } from '@/data/database/types';
import type { Session } from '@/data/server/sendRequest';
import type { ItemValues } from '@/domain/sync/values';
import { inApplyOrder } from './applyItem';
import { fromBase64 } from './base64';
import type { HistoryPart } from './items';
import { refreshList } from './listSync';
import { keyOf, type ItemRef } from './outbox';
import { prepareItems, saveNote, type ChainPoint } from './prepare';
import { numberProblem, readKept, saveProblem, type ProblemKind } from './problems';
import { refreshShownNames } from './shownNames';
import { applyReceived } from './syncWarnings';
import { toPage, type IncomingChange, type OwnAnswer, type PageAnswer } from './syncAnswers';
import { sendSyncRequest, SyncError } from './syncRequest';
import {
  readAccess,
  requireState,
  updateState,
  type CopyAccess,
  type SyncContext,
} from './syncState';
import { settleArchives } from '@/data/bills/archive';
import { recountRefunds } from '@/data/records/refundRows';
import { closeByRemoval, savePlaces, saveVersion } from './versionRows';

const PAGE_SIZE = 100;
const HASH_SIZE = 32;

export async function getPage(session: Session, after: number, limit = PAGE_SIZE) {
  return toPage(
    await sendSyncRequest(session, {
      method: 'GET',
      path: `/v1/copy/changes?after=${after}&limit=${limit}`,
    }),
  );
}

export async function askRepairs(session: Session, places: readonly number[]): Promise<void> {
  for (let start = 0; start < places.length; start += PAGE_SIZE) {
    await sendSyncRequest(session, {
      method: 'POST',
      path: '/v1/copy/repairs',
      body: { places: places.slice(start, start + PAGE_SIZE) },
    });
  }
}

export async function stopIfNewer(sql: Sql): Promise<void> {
  const newer = await sql.first("SELECT 1 FROM sync_problems WHERE kind = 'newer'");
  if (newer) throw new SyncError('update_needed');
}

export async function receivePages(context: SyncContext, session: Session): Promise<OwnAnswer> {
  const { database } = context;
  const damaged: number[] = [];
  for (;;) {
    const state = await requireState(database);
    const page = await getPage(session, state.last_place);
    if (state.generation !== null && page.generation !== state.generation) {
      throw new SyncError('server_restored');
    }
    if (page.lastPlace < state.last_place) throw new SyncError('server_restored');
    if (page.listNumber !== (await readAccess(database)).list.length) {
      await refreshList(context, session);
    }
    damaged.push(...(await takeChanges(context, page.changes, page)));
    await stopIfNewer(database);
    if (!page.more) {
      await askRepairs(session, damaged);
      return page.own;
    }
  }
}

function splitHashes(text: string): Bytes[] {
  const bytes = fromBase64(text);
  return Array.from({ length: Math.floor(bytes.length / HASH_SIZE) }, (_, index) =>
    bytes.slice(index * HASH_SIZE, (index + 1) * HASH_SIZE),
  );
}

function toSends(changes: readonly IncomingChange[]) {
  const sends = new Map<string, Send>();
  const groups = new Map<string, IncomingChange[]>();
  for (const change of changes) {
    const { phone, first, hashes, signature, header, box, boxHash } = change;
    const id = [phone, first, signature].join('/');
    const send = sends.get(id) ?? {
      phone,
      first,
      hashes: splitHashes(hashes),
      signature: fromBase64(signature),
      changes: [],
    };
    send.changes.push({
      header: fromBase64(header),
      box: fromBase64(box),
      boxHash: fromBase64(boxHash),
    });
    sends.set(id, send);
    groups.set(id, [...(groups.get(id) ?? []), change]);
  }
  return { sends: [...sends.values()], ordered: [...groups.values()].flat() };
}

async function readKnown(
  sql: Sql,
  { list }: CopyAccess,
  { numbers, changes }: WantedChanges,
): Promise<KnownChanges> {
  const links = await sql.all<ChainLink>(
    `SELECT phone_id AS phone, number, change_id AS "change", previous, hash FROM sync_chain
     WHERE change_id IN (SELECT value FROM json_each(?)) OR (phone_id, number) IN (
       SELECT json_extract(value, '$.phone'), json_extract(value, '$.number') FROM json_each(?)
     )`,
    [JSON.stringify(changes), JSON.stringify(numbers)],
  );
  const phones = (list.at(-1)?.phones ?? []).map(({ id }) => id);
  const emptied = await sql.all<{ id: string }>(
    `SELECT DISTINCT change_id AS id FROM sync_closed
     WHERE change_id IN (SELECT value FROM json_each(?))
       AND (kind = 'removal' OR phone_id IN (SELECT value FROM json_each(?)))`,
    [JSON.stringify(changes), JSON.stringify(phones)],
  );
  return { links, emptied: emptied.map(({ id }) => id) };
}

export async function takeChanges(
  context: SyncContext,
  changes: readonly IncomingChange[],
  page: Pick<PageAnswer, 'generation'> | null,
  isLast = false,
): Promise<number[]> {
  const { database } = context;
  const access = await readAccess(database);
  const own = changes.filter(({ phone }) => phone === access.phone.id);
  const { sends, ordered } = toSends(changes.filter(({ phone }) => phone !== access.phone.id));
  const received = await receiveChanges({
    ...access,
    readKnown: (wanted) => readKnown(database, access, wanted),
    sends,
  });
  return database.write(async (sql) => {
    const ownItems = await placeOwn(sql, own);
    const touched = new Map<string, ItemRef>();
    const damaged: number[] = [];
    const accepted: { change: Accepted; place: number }[] = [];
    for (const [index, change] of received.entries()) {
      const from = ordered[index];
      if (!from) continue;
      if (change.code === 'accept') accepted.push({ change, place: from.place });
      else if (await takeRefused(sql, context, change, from, isLast)) damaged.push(from.place);
    }
    for (const { change } of accepted) {
      const { type, id } = change.content;
      if (type !== 'note') touched.set(`${type}/${id}`, { type, id });
    }
    for (const item of ownItems) touched.set(keyOf(item), item);
    if (changes.length > 0) {
      for (const item of await readWaitingLinks(sql)) touched.set(keyOf(item), item);
    }
    await prepareItems(sql, context, [...touched.values()].sort(inApplyOrder));
    for (const { change, place } of accepted) {
      await takeAccepted(sql, context, access, change, place, touched);
    }
    await applyReceived(sql, context, [...touched.values()].sort(inApplyOrder));
    if (changes.length > 0) await recountRefunds(sql);
    await settleArchives(sql, context);
    if ((await requireState(sql)).is_joined === 1) {
      await refreshShownNames(sql, context.builtInNames);
    }
    const last = Math.max(0, ...changes.map(({ place }) => place));
    if (page) {
      const { last_place: before } = await requireState(sql);
      await updateState(sql, {
        generation: page.generation,
        last_place: Math.max(before, last),
      });
    }
    return damaged;
  });
}

const readWaitingLinks = (sql: Sql) =>
  sql.all<ItemRef>(
    `SELECT type, item_id AS id FROM sync_inbox
     WHERE type IN ('bill', 'due', 'payment', 'routine', 'routine_period')`,
  );

type Accepted = Extract<ReceivedChange, { code: 'accept' }>;

async function placeOwn(sql: Sql, own: readonly IncomingChange[]): Promise<ItemRef[]> {
  if (own.length === 0) return [];
  const changes = own.map(({ header }) => decodeHeader(fromBase64(header))?.change ?? '');
  const ids = JSON.stringify(changes);
  const rows = await sql.all<{ id: string; header: string; box_hash: string }>(
    `SELECT change_id AS id, header, box_hash FROM sync_sent
     WHERE change_id IN (SELECT value FROM json_each(?))`,
    [ids],
  );
  const sent = new Map(rows.map((row) => [row.id, row]));
  for (const [index, { header, boxHash }] of own.entries()) {
    const row = sent.get(changes[index] ?? '');
    if (row?.header !== header || row.box_hash !== boxHash) throw new SyncError('list_problem');
  }
  await savePlaces(sql, new Map(own.map(({ place }, index) => [changes[index] ?? '', place])));
  const items = await sql.all<ItemRef & { change: string }>(
    `SELECT change_id AS "change", type, item_id AS id FROM sync_versions
     WHERE change_id IN (SELECT value FROM json_each(?))`,
    [ids],
  );
  const itemOf = new Map(items.map(({ change, type, id }) => [change, { type, id }]));
  return changes.flatMap((change) => itemOf.get(change) ?? []);
}

async function saveLink(sql: Sql, { phone, number, change, previous, hash }: ChainLink) {
  await sql.run(
    `INSERT INTO sync_chain (phone_id, number, change_id, previous, hash) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (phone_id, number) DO UPDATE SET is_on_server = 1`,
    [phone, number, change, previous, hash],
  );
}

const clearProblem = (sql: Sql, { phone, number }: ChainLink) =>
  sql.run('DELETE FROM sync_problems WHERE id = ?', [numberProblem(phone, number)]);

async function takeRefused(
  sql: Sql,
  context: SyncContext,
  change: Exclude<ReceivedChange, Accepted>,
  from: IncomingChange,
  isLast: boolean,
): Promise<boolean> {
  const { code, link, header } = change;
  if (link) await saveLink(sql, link);
  if (code === 'emptied') {
    const { change: id, phone, removes } = header;
    await closeByRemoval(sql, { id, phone, removes });
    await sql.run('UPDATE sync_versions SET place = ? WHERE change_id = ?', [from.place, id]);
    await clearProblem(sql, link);
    return false;
  }
  if (code === 'list_fork') throw new SyncError('list_problem');
  const id = header
    ? numberProblem(header.phone, header.number)
    : `place:${from.phone}/${from.place}`;
  const phone = header?.phone ?? from.phone;
  const isKnown =
    code === 'missing' &&
    (await sql.first('SELECT 1 FROM sync_versions WHERE change_id = ?', [header.change]));
  if (isKnown && !isLast) {
    await sql.run('UPDATE sync_versions SET place = ? WHERE change_id = ?', [
      from.place,
      header.change,
    ]);
  }
  const kind = kindOf(code, isLast);
  const isKept = ['newer', 'waiting', 'missing'].includes(kind);
  await saveProblem(sql, context, {
    id,
    kind,
    phone,
    number: header?.number,
    ...(isKept && { kept: from }),
  });
  if (kind === 'newer') await updateState(sql, { state: 'update_needed' });
  return kind !== 'newer' && kind !== 'waiting';
}

function kindOf(code: ReceivedChange['code'], isLast: boolean): ProblemKind {
  if (code === 'format_new') return 'newer';
  if (code === 'fork') return 'fork';
  if (code === 'missing' || code === 'wait') return isLast ? 'missing' : 'waiting';
  return code === 'list_missing' ? 'waiting' : 'damaged';
}

const listOf = <Entry>(value: unknown) => (Array.isArray(value) ? (value as Entry[]) : []);

async function takeAccepted(
  sql: Sql,
  context: SyncContext,
  { list }: CopyAccess,
  { link, header, content }: Accepted,
  place: number,
  touched: Map<string, ItemRef>,
) {
  await saveLink(sql, link);
  await clearProblem(sql, link);
  await saveSeen(sql, context, link.phone, listOf<{ phone: string; number: number }>(content.seen));
  await closeByRemoval(sql, { id: link.change, phone: link.phone, removes: header.removes });
  await touchRemoved(sql, header.removes, touched);
  const { type, id } = content;
  if (type === 'note') {
    await saveNote(sql, {
      id: link.change,
      phone: link.phone,
      closes: listOf<string>(content.closes),
      ends: listOf<ChainPoint>(content.ends),
    });
    return;
  }
  const newest = list.at(-1);
  if (type === 'phone' && (id !== link.phone || !newest)) return;
  await saveVersion(sql, {
    id: link.change,
    item: { type, id },
    phone: link.phone,
    number: link.number,
    place,
    parents: listOf<string>(content.parents),
    values: (content.values ?? null) as ItemValues | null,
    history: listOf<HistoryPart>(content.history),
  });
}

async function touchRemoved(sql: Sql, removes: readonly string[], touched: Map<string, ItemRef>) {
  if (removes.length === 0) return;
  const items = await sql.all<ItemRef>(
    `SELECT DISTINCT type, item_id AS id FROM sync_versions
     WHERE change_id IN (SELECT value FROM json_each(?))`,
    [JSON.stringify(removes)],
  );
  for (const item of items) touched.set(`${item.type}/${item.id}`, item);
}

async function saveSeen(
  sql: Sql,
  { now }: SyncContext,
  source: string,
  seen: readonly { phone: string; number: number }[],
) {
  for (const { phone, number } of seen) {
    if (typeof phone !== 'string' || !Number.isSafeInteger(number) || phone === source) continue;
    await sql.run(
      `INSERT INTO sync_phones (phone_id, seen_number, seen_since) VALUES (?, ?, ?)
       ON CONFLICT (phone_id) DO UPDATE SET
         seen_number = excluded.seen_number, seen_since = excluded.seen_since
       WHERE excluded.seen_number > seen_number`,
      [phone, number, now()],
    );
  }
}

export async function takeKept(
  context: SyncContext,
  kinds: readonly ProblemKind[],
  isLast: boolean,
): Promise<number[]> {
  const kept = await readKept(context.database, kinds);
  return kept.length > 0 ? takeChanges(context, kept, null, isLast) : [];
}

export const isStillListed = ({ list }: CopyAccess, phone: string) => {
  const newest = list.at(-1);
  return newest !== undefined && hasPhone(newest, phone);
};
