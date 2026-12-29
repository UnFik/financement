import { countUnsent } from './outbox';
import { settleJoin } from './join';
import { connectSession, giveNewerList, refreshList } from './listSync';
import { getPage, receivePages, takeKept } from './receivePages';
import { lockReady, prepareQueue, sendAgain, sendLocked } from './sendChanges';
import { isWorking, markWorking, withSession } from './sessionState';
import { settle } from './settle';
import { endLaterSessions } from './laterSessions';
import { toAccount, type OwnAnswer } from './syncAnswers';
import { hasCode, sendSyncRequest, SyncError } from './syncRequest';
import {
  readList,
  readSession,
  readState,
  requireState,
  updateState,
  type SyncContext,
} from './syncState';
import type { Session } from '@/data/server/sendRequest';
import { takeTurn } from './turns';

export type SyncOutcome =
  | { readonly code: 'done' | 'not_ready' }
  | { readonly code: 'failed'; readonly reason: string; readonly waitSeconds: number | null };

const MAX_TRIES = 5;
const MAX_ROUNDS = 8;
const MAX_REPAIRS = 1_000;
const HOLD_SECONDS = 600;

const running = new WeakMap<object, Promise<SyncOutcome>>();

export const isSyncRunning = ({ database }: Pick<SyncContext, 'database'>) => running.has(database);

export function syncNow(context: SyncContext): Promise<SyncOutcome> {
  const { database } = context;
  const present = running.get(database);
  if (present) return present;
  const sync = takeTurn(context, () => runTurn(context)).finally(() => running.delete(database));
  running.set(database, sync);
  return sync;
}

async function runTurn(context: SyncContext): Promise<SyncOutcome> {
  await endLaterSessions(context);
  const outcome = await runSync(context);
  await endLaterSessions(context);
  return outcome;
}

async function runSync(context: SyncContext): Promise<SyncOutcome> {
  if (!(await readSession(context.database))) return { code: 'not_ready' };
  try {
    return await withSession(context, async (session): Promise<SyncOutcome> => {
      if (!isWorking(await readState(context.database))) return { code: 'not_ready' };
      await completeSync(context, session);
      return { code: 'done' };
    });
  } catch (error) {
    if (hasCode(error, 'session_replaced', 'sync_not_started')) return { code: 'not_ready' };
    if (!(error instanceof SyncError)) throw error;
    const { code: reason, waitSeconds } = error;
    return {
      code: 'failed',
      reason,
      waitSeconds: reason === 'phone_held' ? HOLD_SECONDS : waitSeconds,
    };
  }
}

export async function completeSync(context: SyncContext, session: Session): Promise<void> {
  await withRepeats(context, session, async () => {
    await prepareSync(context, session);
    await exchangeChanges(context, session);
  });
  await markWorking(context, session);
}

async function withRepeats(context: SyncContext, session: Session, task: () => Promise<void>) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await task();
    } catch (error) {
      if (attempt === MAX_TRIES) throw error;
      if (hasCode(error, 'server_restored')) await beginAgain(context);
      else if (hasCode(error, 'phone_not_listed', 'newer_list_needed')) {
        await context.database.write((sql) => updateState(sql, { session_check: null }));
      } else if (hasCode(error, 'key_replaced', 'list_missing')) {
        await refreshList(context, session);
      } else if (!hasCode(error, 'number_wrong')) throw error;
    }
  }
}

async function beginAgain({ database }: SyncContext) {
  await database.write(async (sql) => {
    await updateState(sql, { generation: null, last_place: 0, session_check: null });
    await sql.run('UPDATE sync_versions SET place = NULL');
    await sql.run('UPDATE sync_chain SET is_on_server = 0');
  });
}

async function prepareSync(context: SyncContext, session: Session) {
  const { database } = context;
  const account = toAccount(await sendSyncRequest(session, { method: 'GET', path: '/v1/account' }));
  const state = await requireState(database);
  if (account.copyId !== null && account.copyId !== state.copy_id) {
    throw new SyncError('copy_replaced');
  }
  if (state.generation !== null && state.generation !== account.generation) {
    await beginAgain(context);
  }
  if (account.copyId === null) await giveNewerList(context, session, null);
  await connect(context, session);
  const { length } = await readList(database);
  if (account.listNumber > length) await refreshList(context, session);
}

async function connect(context: SyncContext, session: Session) {
  try {
    await connectSession(context, session);
  } catch (error) {
    if (!hasCode(error, 'phone_not_listed', 'newer_list_needed')) throw error;
    await refreshList(context, session);
    await connectSession(context, session);
  }
}

async function exchangeChanges(context: SyncContext, session: Session) {
  const { database, now } = context;
  await takeKept(context, ['newer'], false);
  if ((await requireState(database)).state === 'update_needed') await stopIfNewer(context);
  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const own = await receivePages(context, session);
    await settle(context, session);
    await settleJoin(context);
    const isRepaired = await repairOwn(context, session, own);
    const isSent =
      (await requireState(database)).is_joined === 1 && (await sendAll(context, session));
    if (isRepaired || isSent) continue;
    await database.write((sql) => updateState(sql, { synced_at: now() }));
    return;
  }
}

async function stopIfNewer({ database }: SyncContext) {
  const newer = await database.first("SELECT 1 FROM sync_problems WHERE kind = 'newer'");
  if (newer) throw new SyncError('update_needed');
}

async function repairOwn(context: SyncContext, session: Session, first: OwnAnswer) {
  const { database } = context;
  let own = first;
  for (let count = 0; count < MAX_REPAIRS; count += 1) {
    if (!(await sendAgain(context, session, own))) return count > 0;
    const { last_place: last } = await requireState(database);
    ({ own } = await getPage(session, last, 1));
  }
  return true;
}

async function sendAll(context: SyncContext, session: Session) {
  let isSent = await sendLocked(context, session);
  while ((await prepareQueue(context)) > 0 || (await hasReady(context))) {
    while (await lockReady(context));
    isSent = (await sendLocked(context, session)) || isSent;
  }
  return isSent;
}

const hasReady = ({ database }: SyncContext) =>
  database.first("SELECT 1 FROM sync_sent WHERE state = 'ready'");

export const getUnsentCount = ({ database }: SyncContext) => countUnsent(database);
