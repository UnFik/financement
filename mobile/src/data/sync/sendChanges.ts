import { lastCheckpoint, NO_CHANGE, type ChainEnd } from '@/data/crypto/checkpoints';
import type { Content } from '@/data/crypto/content';
import { changeHash, decodeHeader } from '@/data/crypto/header';
import {
  lockAgain,
  lockChanges,
  MAX_SEND,
  signSend,
  type LockedChange,
  type Send,
} from '@/data/crypto/send';
import type { Sql } from '@/data/database/types';
import type { Session } from '@/data/server/sendRequest';
import { fromBase64, toBase64 } from './base64';
import { queueItem, type ItemRef } from './outbox';
import { addNote, prepareItem, prepareItems } from './prepare';
import { isPresent } from './sessionState';
import { toPlaces, type OwnAnswer } from './syncAnswers';
import { sendSyncRequest, SyncError } from './syncRequest';
import {
  readAccess,
  readList,
  requireState,
  updateState,
  type CopyAccess,
  type SyncContext,
} from './syncState';
import { savePlaces } from './versionRows';
import { recountRefunds } from '@/data/records/refundRows';

const LARGEST_SEND = 1_300_000;

interface SentRow {
  number: number;
  change_id: string;
  type: ItemRef['type'] | 'note';
  item_id: string;
  header: string;
  box: string;
  box_hash: string;
  send_first: number;
}

const lockAccess = ({ own, list, dataKeys, phone }: CopyAccess) => ({
  own,
  list,
  dataKeys,
  phone: phone.id,
});

const toLocked = ({ header, box, box_hash }: SentRow): LockedChange => ({
  header: fromBase64(header),
  box: fromBase64(box),
  boxHash: fromBase64(box_hash),
});

export async function raiseNextNumber(sql: Sql): Promise<void> {
  const { phone_id: phone, next_number: next } = await requireState(sql);
  const lowest = lastCheckpoint(await readList(sql), phone).number + 1;
  if (next < lowest) await updateState(sql, { next_number: lowest });
}

const isDeletedOrSmallerRefund = `type = 'refund' AND NOT EXISTS (
  SELECT 1 FROM refunds WHERE refunds.id = item_id AND deleted_at IS NULL AND amount >= coalesce((
    SELECT json_extract(value_before, '$.amount') FROM change_log
    WHERE entity = 'refund' AND entity_id = item_id AND is_sent = 0
    ORDER BY changed_at, entry_id LIMIT 1
  ), 0))`;

const typeOrder = [
  'bill',
  'due',
  'payment',
  'record',
  'refund',
  'start_day',
  'limit',
  'move',
  'routine',
  'routine_period',
];

const sendOrder = `CASE
  WHEN type = 'phone' THEN 0
  WHEN type = 'wallet' THEN 1
  WHEN type = 'category' THEN 2
  WHEN type = 'favorite' THEN 3
  WHEN ${isDeletedOrSmallerRefund} THEN 4
  ${typeOrder.map((type, index) => `WHEN type = '${type}' THEN ${index + 5}`).join('\n  ')}
  ELSE ${typeOrder.length + 5}
END`;

export async function prepareQueue(context: SyncContext): Promise<number> {
  return context.database.write(async (sql) => {
    await raiseNextNumber(sql);
    const rows = await sql.all<ItemRef>(
      `SELECT type, item_id AS id FROM sync_outbox WHERE is_too_large = 0
       ORDER BY ${sendOrder}, queued_at, item_id LIMIT ?`,
      [MAX_SEND],
    );
    await prepareItems(sql, context, rows);
    return rows.length;
  });
}

function toSends(access: CopyAccess, changes: readonly LockedChange[]): Send[] {
  const groups: LockedChange[][] = [];
  let size = 0;
  for (const change of changes) {
    const group = groups.at(-1);
    size += change.box.length + change.header.length;
    if (!group || group.length === MAX_SEND || size > LARGEST_SEND) {
      groups.push([change]);
      size = change.box.length + change.header.length;
    } else {
      group.push(change);
    }
  }
  return groups.map((group) => signSend(access.own, access.phone, group));
}

async function saveSend(sql: Sql, { first, hashes, signature, changes }: Send) {
  const bytes = new Uint8Array(hashes.length * 32);
  hashes.forEach((hash, index) => bytes.set(hash, index * 32));
  await sql.run('INSERT INTO sync_sends (first, hashes, signature) VALUES (?, ?, ?)', [
    first,
    toBase64(bytes),
    toBase64(signature),
  ]);
  for (const [index, { header, box, boxHash }] of changes.entries()) {
    await sql.run(
      `UPDATE sync_sent SET state = 'locked', content = NULL, header = ?, box = ?, box_hash = ?,
         hash = ?, send_first = ?, confirmed_at = NULL WHERE number = ?`,
      [
        toBase64(header),
        toBase64(box),
        toBase64(boxHash),
        changeHash(header, boxHash),
        first,
        first + index,
      ],
    );
  }
}

export async function lockReady(context: SyncContext): Promise<boolean> {
  const { database } = context;
  const rows = await database.all<{
    number: number;
    change_id: string;
    content: string;
    removes: string;
  }>(
    `SELECT number, change_id, content, removes FROM sync_sent WHERE state = 'ready'
     ORDER BY number LIMIT ?`,
    [MAX_SEND],
  );
  const [first] = rows;
  if (!first) return false;
  const access = await readAccess(database);
  const before = await database.first<ChainEnd>(
    'SELECT number, hash FROM sync_sent WHERE number = ?',
    [first.number - 1],
  );
  const changes = await lockChanges(
    lockAccess(access),
    before ?? NO_CHANGE,
    rows.map(({ change_id: id, content, removes }) => ({
      id,
      content: JSON.parse(content) as Content,
      removes: JSON.parse(removes) as string[],
    })),
  );
  const sends = toSends(access, changes);
  await database.write(async (sql) => {
    for (const send of sends) await saveSend(sql, send);
  });
  return true;
}

export interface LockedAgain {
  readonly first: number;
  readonly sends: readonly Send[];
  readonly rows: readonly SentRow[];
}

export async function lockSentAgain(sql: Sql, access: CopyAccess): Promise<LockedAgain | null> {
  const from = lastCheckpoint(access.list, access.phone.id).number;
  const rows = await sql.all<SentRow>(
    "SELECT * FROM sync_sent WHERE state <> 'ready' AND number >= ? ORDER BY number",
    [from],
  );
  if (rows.length === 0) return null;
  const again = await lockAgain(lockAccess(access), rows.map(toLocked));
  if (again.code === 'fork') throw new SyncError('list_problem');
  if (again.code !== 'ok') throw new SyncError('own_change_damaged');
  const first = again.changes[0] && decodeHeader(again.changes[0].header)?.number;
  if (!first) return null;
  return {
    first,
    sends: toSends(access, again.changes),
    rows: rows.filter(({ number }) => number >= first),
  };
}

export async function saveLockedAgain(
  sql: Sql,
  context: SyncContext,
  { first, sends, rows }: LockedAgain,
): Promise<void> {
  await sql.run("UPDATE sync_sent SET send_first = NULL WHERE number >= ? AND state <> 'ready'", [
    first,
  ]);
  await sql.run('DELETE FROM sync_sends WHERE first >= ?', [first]);
  for (const send of sends) await saveSend(sql, send);
  await explainEmpty(sql, context, rows);
}

async function explainEmpty(sql: Sql, context: SyncContext, rows: readonly SentRow[]) {
  const closes: string[] = [];
  for (const { change_id: id, type, item_id: item, box } of rows) {
    if (box !== '' || type === 'note') continue;
    const closed = await sql.first(
      `SELECT 1 FROM sync_closed WHERE change_id = ? AND (kind = 'removal' OR phone_id = (
         SELECT phone_id FROM sync_state))`,
      [id],
    );
    if (closed) continue;
    await queueItem(sql, context, { type, id: item }, true);
    await prepareItem(sql, context, { type, id: item });
    closes.push(id);
  }
  if (closes.length > 0) await addNote(sql, context, { closes });
}

async function postSend(context: SyncContext, session: Session, rows: readonly SentRow[]) {
  const { database } = context;
  const send = await database.first<{ hashes: string; signature: string }>(
    'SELECT hashes, signature FROM sync_sends WHERE first = ?',
    [rows[0]?.send_first ?? 0],
  );
  if (!send) throw new SyncError('own_change_damaged');
  if (!(await isPresent(database, session))) throw new SyncError('session_replaced');
  const answer = await sendSyncRequest(session, {
    method: 'POST',
    path: '/v1/copy/changes',
    body: {
      sends: [
        {
          first: rows[0]?.send_first,
          ...send,
          changes: rows.map(({ header, box, box_hash }) => ({ header, box, box_hash })),
        },
      ],
    },
  });
  const places = toPlaces(answer);
  if (places.length !== rows.length) throw new SyncError('answer_not_correct');
  await database.write((sql) => confirm(sql, context, rows, places));
}

async function confirm(
  sql: Sql,
  { now }: SyncContext,
  rows: readonly SentRow[],
  places: readonly number[],
) {
  await sql.run(
    `UPDATE sync_sent SET state = 'confirmed', confirmed_at = ?,
       box = CASE WHEN EXISTS (
         SELECT 1 FROM sync_closed WHERE change_id = sync_sent.change_id AND kind = 'removal'
       ) THEN '' ELSE box END
     WHERE number IN (SELECT value FROM json_each(?))`,
    [now(), JSON.stringify(rows.map(({ number }) => number))],
  );
  await savePlaces(
    sql,
    new Map(rows.map(({ change_id: id }, index) => [id, places[index] ?? null])),
  );
  await recountRefunds(sql);
}

export async function sendLocked(context: SyncContext, session: Session): Promise<boolean> {
  for (let isSent = false; ; isSent = true) {
    const rows = await context.database.all<SentRow>(
      `SELECT * FROM sync_sent WHERE state = 'locked' AND send_first = (
         SELECT min(send_first) FROM sync_sent WHERE state = 'locked'
       ) ORDER BY number`,
    );
    if (rows.length === 0) return isSent;
    await postSend(context, session, rows);
  }
}

export async function sendAgain(
  context: SyncContext,
  session: Session,
  { nextNumber, missing, repairs }: OwnAnswer,
): Promise<boolean> {
  const rows = await context.database.write(async (sql) => {
    const found = await sql.all<SentRow>(
      `SELECT * FROM sync_sent WHERE state <> 'ready' AND (
         number IN (SELECT value FROM json_each(?))
         OR (number >= ? AND state = 'confirmed')
         OR EXISTS (SELECT 1 FROM json_each(?) AS gap
           WHERE number BETWEEN json_extract(gap.value, '$.first') AND json_extract(gap.value, '$.last'))
       ) ORDER BY number`,
      [JSON.stringify(repairs), nextNumber, JSON.stringify(missing)],
    );
    await explainEmpty(sql, context, found);
    return found;
  });
  const firsts = new Set(rows.map(({ send_first: first }) => first));
  for (const first of firsts) {
    await postSend(
      context,
      session,
      rows.filter((row) => row.send_first === first),
    );
  }
  return rows.length > 0;
}
