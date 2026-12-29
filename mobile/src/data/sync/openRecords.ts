import { fromHex, toHex, ZERO_ID, type Bytes } from '@/data/crypto/bytes';
import { hasPhone } from '@/data/crypto/checkpoints';
import { joinByCode } from '@/data/crypto/joinByCode';
import { finishJoin, newJoinRequest, showJoinQr } from '@/data/crypto/joinByQr';
import { openDataKeys } from '@/data/crypto/keyBox';
import { publicKeys } from '@/data/crypto/keys';
import { extendList, needsNewApp, type SignedEntry } from '@/data/crypto/phoneList';
import { isCurrentCode, readRecoveryCode, recoveryKeys } from '@/data/crypto/recoveryCode';
import type { Session } from '@/data/server/sendRequest';
import { idToText, toBase64 } from './base64';
import { bodyOfBoxes, bodyOfEntry, connectSession, getKeys, saveEntries } from './listSync';
import { beginState } from './phoneState';
import { withSession } from './sessionState';
import { toAccount, toJoin, type KeysAnswer } from './syncAnswers';
import { hasCode, sendSyncRequest, SyncError } from './syncRequest';
import {
  phoneKeysOf,
  readIdentity,
  readState,
  requireState,
  updateState,
  type CopyAccess,
  type SyncContext,
} from './syncState';
import { takeTurn } from './turns';

const MAX_TRIES = 3;

export interface JoinQr {
  readonly text: string;
  readonly expiresAt: number;
}

export type JoinQrState = 'waiting' | 'open' | 'not_valid';

async function lockIn(context: SyncContext, phoneName: string) {
  await context.database.write(async (sql) => {
    if ((await readState(sql))?.state === 'locked') return;
    await beginState(sql, context, { state: 'locked', phoneName, copy: null });
  });
}

async function openAccess(context: SyncContext, access: CopyAccess, entries: SignedEntry[]) {
  await saveEntries(context, access, entries);
  await context.database.write((sql) =>
    updateState(sql, { state: 'join_question', join_id: null, join_secret: null }),
  );
}

export function openWithCode(
  context: SyncContext,
  { text, phoneName }: { text: string; phoneName: string },
): Promise<void> {
  return takeTurn(context, () =>
    withSession(context, async (session) => {
      await lockIn(context, phoneName);
      for (let attempt = 1; ; attempt += 1) {
        try {
          return await tryCode(context, session, text);
        } catch (error) {
          if (attempt === MAX_TRIES || !hasCode(error, 'order_bad')) throw error;
        }
      }
    }),
  );
}

async function tryCode(context: SyncContext, session: Session, text: string) {
  const { database } = context;
  const answer = await getKeys(session);
  const bytes = readRecoveryCode(text);
  if (!bytes) throw new SyncError('code_not_correct');
  if (answer.newerNumber !== null) throw new SyncError('newer_list_needed');
  await database.write((sql) => updateState(sql, { copy_id: answer.copyId }));
  const own = await readIdentity(database);
  const phone = phoneKeysOf(await requireState(database));
  const list = readServerList(answer, own);
  const code = recoveryKeys(bytes, own);
  if (!isCurrentCode(list, code)) throw new SyncError('code_not_correct');
  const locked = {
    own,
    list,
    keyBoxes: codeBoxes(answer, list.at(-1)?.key ?? 1),
    oldKeyBoxes: answer.oldKeys,
  };
  const newest = list.at(-1);
  if (newest && hasPhone(newest, phone.id)) {
    const receiver = { id: ZERO_ID, boxSecret: code.boxSecret };
    const opened = await openDataKeys({ ...locked, receiver });
    if (opened.code !== 'ok') throw new SyncError('list_problem');
    const { dataKeys } = opened;
    return openAccess(context, { own, list, dataKeys, phone }, [...answer.list]);
  }
  const joined = await joinByCode({ ...locked, code: bytes, phone });
  if (joined.code !== 'ok') throw new SyncError('list_problem');
  await sendSyncRequest(session, {
    method: 'POST',
    path: '/v1/copy/keys',
    body: { entries: [bodyOfEntry(joined.signed)], ...bodyOfBoxes([joined.keyBox]) },
  });
  const access = { own, list: joined.list, dataKeys: joined.dataKeys, phone };
  await openAccess(context, access, [...answer.list, joined.signed]);
}

function readServerList(answer: KeysAnswer, own: CopyAccess['own']) {
  if (answer.list.some(needsNewApp)) throw new SyncError('update_needed');
  const checked = extendList([], answer.list, own);
  if (checked.code !== 'ok') throw new SyncError('list_problem');
  return checked.list;
}

const codeBoxes = ({ codeKeyBox }: KeysAnswer, key: number) =>
  codeKeyBox ? [{ key, receiver: ZERO_ID, box: codeKeyBox }] : [];

export function makeJoinQr(context: SyncContext, phoneName: string): Promise<JoinQr | 'open'> {
  return takeTurn(context, () =>
    withSession(context, async (session) => {
      const { database } = context;
      await lockIn(context, phoneName);
      if ((await requireState(database)).join_id && (await tryJoin(context, session)) === 'open') {
        return 'open';
      }
      const { copyId } = toAccount(
        await sendSyncRequest(session, { method: 'GET', path: '/v1/account' }),
      );
      if (copyId === null) throw new SyncError('copy_missing');
      const phone = phoneKeysOf(await requireState(database));
      const request = newJoinRequest(phone);
      const { signKey, boxKey } = publicKeys(phone);
      const answer = await sendSyncRequest(session, {
        method: 'POST',
        path: '/v1/copy/joins',
        body: {
          join_id: idToText(request.id),
          phone_id: idToText(phone.id),
          sign_key: toBase64(fromHex(signKey)),
          box_key: toBase64(fromHex(boxKey)),
        },
      });
      await database.write((sql) =>
        updateState(sql, {
          copy_id: copyId,
          join_id: request.id,
          join_secret: toHex(request.secret),
        }),
      );
      const text = showJoinQr(await readIdentity(database), request);
      return { text, expiresAt: toJoin(answer).expiresAt };
    }),
  );
}

export function checkJoinQr(context: SyncContext): Promise<JoinQrState> {
  return takeTurn(context, () => withSession(context, (session) => tryJoin(context, session)));
}

async function tryJoin(context: SyncContext, session: Session): Promise<JoinQrState> {
  const { join_id: id, join_secret: secret, state } = await requireState(context.database);
  if (state !== 'locked') return 'open';
  if (!id || !secret) return 'not_valid';
  try {
    const path = `/v1/copy/joins/${idToText(id)}` as const;
    const { approval } = toJoin(await sendSyncRequest(session, { method: 'GET', path }));
    if (!approval) return 'waiting';
    await completeJoin(context, session, { id, secret: fromHex(secret), approval });
    return 'open';
  } catch (error) {
    if (hasCode(error, 'join_not_valid')) return 'not_valid';
    throw error;
  }
}

async function completeJoin(
  context: SyncContext,
  session: Session,
  { id, secret, approval }: { id: string; secret: Bytes; approval: Bytes },
) {
  const { database } = context;
  await connectSession(context, session);
  const answer = await getKeys(session);
  const own = await readIdentity(database);
  if (answer.copyId !== own.copy) throw new SyncError('join_not_valid');
  const phone = phoneKeysOf(await requireState(database));
  const list = readServerList(answer, own);
  const request = { id, secret, phone: { id: phone.id, ...publicKeys(phone) } };
  const joined = await finishJoin({
    own,
    request,
    phone,
    approval,
    entries: answer.list,
    keyBoxes: answer.keyBox
      ? [{ key: list.at(-1)?.key ?? 1, receiver: phone.id, box: answer.keyBox }]
      : [],
    oldKeyBoxes: answer.oldKeys,
  });
  if (joined.code !== 'ok') throw new SyncError('list_problem');
  const { dataKeys } = joined;
  await openAccess(context, { own, list, dataKeys, phone }, [...answer.list]);
}
