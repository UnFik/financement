import { sha256 } from '@noble/hashes/sha2.js';

import { toHex, ZERO_ID } from '@/data/crypto/bytes';
import { hasPhone } from '@/data/crypto/checkpoints';
import { lockDataKeyForList, lockOldKey, openDataKeys, type KeyBox } from '@/data/crypto/keyBox';
import {
  extendList,
  KINDS,
  needsNewApp,
  type ListEntry,
  type SignedEntry,
} from '@/data/crypto/phoneList';
import { signSession } from '@/data/crypto/session';
import type { Sql } from '@/data/database/types';
import type { Session } from '@/data/server/sendRequest';
import { fromUrlText, idToText, toBase64 } from './base64';
import { queueItem, type SyncedType } from './outbox';
import { lockSentAgain, saveLockedAgain } from './sendChanges';
import { toKeys, type KeysAnswer } from './syncAnswers';
import { hasCode, sendSyncRequest, SyncError } from './syncRequest';
import {
  readAccess,
  readSignedList,
  requireState,
  saveDataKeys,
  saveEntry,
  updateState,
  type CopyAccess,
  type SyncContext,
} from './syncState';

export const getKeys = async (session: Session) =>
  toKeys(await sendSyncRequest(session, { method: 'GET', path: '/v1/copy/keys' }));

const isSameEntry = (first: SignedEntry, second: SignedEntry | undefined) =>
  second !== undefined &&
  toHex(first.entry) === toHex(second.entry) &&
  toHex(first.signature) === toHex(second.signature);

const sessionCheck = ({ token }: Session) => toHex(sha256(fromUrlText(token)));

export async function connectSession(context: SyncContext, session: Session): Promise<void> {
  const { database } = context;
  const check = sessionCheck(session);
  if ((await requireState(database)).session_check === check) return;
  const { own, phone } = await readAccess(database);
  await sendSyncRequest(session, {
    method: 'PUT',
    path: '/v1/sessions/current/phone',
    body: {
      phone_id: idToText(phone.id),
      signature: toBase64(signSession(own, phone, fromUrlText(session.token))),
    },
  });
  await database.write((sql) => updateState(sql, { session_check: check }));
}

export async function refreshList(context: SyncContext, session: Session): Promise<void> {
  const { database } = context;
  const known = await readSignedList(database);
  const access = await readAccess(database);
  const answer = await getKeys(session);
  if (answer.copyId !== access.own.copy) throw new SyncError('copy_replaced');
  const isBehind = answer.list.length < known.length || answer.newerNumber !== null;
  if (isBehind) return giveNewerList(context, session, answer);
  if (!known.every((entry, index) => isSameEntry(entry, answer.list[index]))) {
    throw new SyncError('list_problem');
  }
  const received = answer.list.slice(known.length);
  if (received.length === 0) return;
  if (received.some(needsNewApp)) throw new SyncError('update_needed');
  const extended = extendList(access.list, received, access.own);
  if (extended.code !== 'ok') throw new SyncError('list_problem');
  const { list } = extended;
  const newest = list.at(-1);
  if (!newest || !hasPhone(newest, access.phone.id)) throw new SyncError('phone_removed');
  const dataKeys = await openKeys(access, list, answer);
  await saveEntries(context, { ...access, list, dataKeys }, received);
}

async function openKeys(access: CopyAccess, list: readonly ListEntry[], answer: KeysAnswer) {
  const { own, phone, dataKeys } = access;
  const newest = list.at(-1)?.key ?? 0;
  if (!dataKeys.has(newest) && !answer.keyBox) throw new SyncError('phone_not_listed');
  const keyBoxes: KeyBox[] = answer.keyBox
    ? [{ key: newest, receiver: phone.id, box: answer.keyBox }]
    : [];
  const opened = await openDataKeys({
    own,
    list,
    receiver: phone,
    keyBoxes,
    oldKeyBoxes: answer.oldKeys,
    known: dataKeys,
  });
  if (opened.code !== 'ok') throw new SyncError('list_problem');
  return opened.dataKeys;
}

export async function saveEntries(
  context: SyncContext,
  access: CopyAccess,
  entries: readonly SignedEntry[],
): Promise<void> {
  const { database } = context;
  const { list, dataKeys } = access;
  const first = list.length - entries.length;
  const again = await lockSentAgain(database, access);
  await database.write(async (sql) => {
    await saveDataKeys(sql, dataKeys);
    for (const [index, signed] of entries.entries()) {
      await saveEntry(sql, first + index + 1, signed);
      const before = list[first + index - 1];
      const entry = list[first + index];
      if (!before || !entry) continue;
      await saveNotices(sql, context, before, entry, access.phone.id);
      await closeChains(sql, context, before, entry, access.phone.id);
    }
    if (again) await saveLockedAgain(sql, context, again);
  });
}

async function saveNotices(
  sql: Sql,
  { now }: SyncContext,
  before: ListEntry,
  entry: ListEntry,
  own: string,
) {
  if (entry.signer === own || !hasPhone(before, own)) return;
  const added = entry.phones.filter(({ id }) => !hasPhone(before, id));
  const gone = before.phones.filter(({ id }) => !hasPhone(entry, id));
  const notices = [
    ...added.map(({ id }) => ['phone_added', id] as const),
    ...gone.map(({ id }) => ['phone_removed', id] as const),
    ...(entry.kind === KINDS.newKeys ? [['code_replaced', null] as const] : []),
  ];
  for (const [kind, subject] of notices) {
    await sql.run(
      'INSERT OR IGNORE INTO sync_notices (id, kind, subject_id, made_at) VALUES (?, ?, ?, ?)',
      [`list:${entry.number}:${kind}:${subject ?? ''}`, kind, subject, now()],
    );
  }
}

async function closeChains(
  sql: Sql,
  context: SyncContext,
  before: ListEntry,
  entry: ListEntry,
  own: string,
) {
  for (const { phone, number } of entry.checkpoints) {
    const isGone = !hasPhone(entry, phone);
    if (phone === own || (entry.key === before.key && !isGone)) continue;
    if (isGone) {
      const lost = await sql.all<{ type: SyncedType; id: string }>(
        `SELECT DISTINCT v.type, v.item_id AS id FROM sync_versions v
         JOIN sync_chain c ON c.change_id = v.change_id
         WHERE c.phone_id = ? AND c.number > ? AND v.type <> 'phone'`,
        [phone, number],
      );
      for (const item of lost) await queueItem(sql, context, item, true);
    }
    await sql.run('DELETE FROM sync_chain WHERE phone_id = ? AND number > ?', [phone, number]);
  }
}

export async function keyBoxesOf({ own, list, dataKeys }: CopyAccess) {
  const newest = list.at(-1);
  const dataKey = newest && dataKeys.get(newest.key);
  if (!newest || !dataKey) throw new SyncError('list_problem');
  const boxes = await lockDataKeyForList(own, newest, dataKey);
  return bodyOfBoxes(boxes);
}

export function bodyOfBoxes(boxes: readonly KeyBox[]) {
  const code = boxes.find(({ receiver }) => receiver === ZERO_ID);
  return {
    key_boxes: boxes
      .filter((box) => box !== code)
      .map(({ receiver, box }) => ({ phone_id: idToText(receiver), box: toBase64(box) })),
    ...(code && { code_key_box: toBase64(code.box) }),
  };
}

export const bodyOfEntry = ({ entry, signature, codeSignature }: SignedEntry) => ({
  entry: toBase64(entry),
  signature: toBase64(signature),
  code_signature: codeSignature && toBase64(codeSignature),
});

export async function giveNewerList(
  context: SyncContext,
  session: Session,
  answer: KeysAnswer | null,
): Promise<void> {
  const { database } = context;
  const known = await readSignedList(database);
  const access = await readAccess(database);
  const { own, list, dataKeys, phone } = access;
  const serverList = answer?.list ?? [];
  if ((answer?.newerNumber ?? 0) > known.length) throw new SyncError('newer_list_needed');
  if (!serverList.every((entry, index) => isSameEntry(entry, known[index]))) {
    throw new SyncError('list_problem');
  }
  const newestKey = list.at(-1)?.key ?? 1;
  const oldKeys = await Promise.all(
    Array.from({ length: newestKey - 1 }, (_, index) =>
      lockOldKey(own, { oldKey: index + 1, newKey: index + 2 }, dataKeys),
    ),
  );
  try {
    await sendSyncRequest(session, {
      method: 'POST',
      path: '/v1/copy/keys',
      body: {
        entries: known.slice(serverList.length).map(bodyOfEntry),
        ...(await keyBoxesOf(access)),
        old_keys: oldKeys.map(({ oldKey, newKey, box }) => ({
          old_number: oldKey,
          new_number: newKey,
          box: toBase64(box),
        })),
        phone_id: idToText(phone.id),
        phone_signature: toBase64(signSession(own, phone, fromUrlText(session.token))),
      },
    });
  } catch (error) {
    if (hasCode(error, 'copy_deleted', 'copy_missing')) throw new SyncError('copy_replaced');
    throw error;
  }
  await database.write((sql) => updateState(sql, { session_check: sessionCheck(session) }));
}
