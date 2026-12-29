import { decodeEntry } from '@/data/crypto/phoneList';
import type { Sql } from '@/data/database/types';
import type { Session } from '@/data/server/sendRequest';
import { textToId } from './base64';
import { SyncError } from './syncRequest';
import {
  readSession,
  readSignedList,
  readState,
  updateState,
  type SyncContext,
  type SyncState,
  type SyncStateName,
} from './syncState';
import { forgetBudgets } from './syncWarnings';

const copyTables = [
  'sync_sent',
  'sync_sends',
  'sync_state',
  'sync_keys',
  'sync_list',
  'sync_outbox',
  'sync_chain',
  'sync_versions',
  'sync_closed',
  'sync_ends',
  'sync_phones',
  'sync_inbox',
  'sync_problems',
  'sync_notices',
];

const workingStates: readonly SyncStateName[] = [
  'active',
  'join_question',
  'update_needed',
  'list_problem',
  'sign_in_again',
  'signed_out',
];

export async function forgetCopy(sql: Sql): Promise<void> {
  for (const table of copyTables) await sql.run(`DELETE FROM ${table}`);
  await sql.run('UPDATE change_log SET is_sent = 0');
  await forgetBudgets(sql);
}

export async function isOfOtherAccount(sql: Sql, { accountId }: Session): Promise<boolean> {
  const [first] = await readSignedList(sql);
  const entry = first && decodeEntry(first.entry);
  return Boolean(entry && entry.account !== textToId(accountId));
}

export async function requireSession(context: SyncContext): Promise<Session> {
  const session = await readSession(context.database);
  if (!session) throw new SyncError('session_ended');
  if (await isOfOtherAccount(context.database, session)) {
    await context.database.write(forgetCopy);
  }
  return session;
}

export const isWorking = (state: SyncState | null): state is SyncState =>
  state !== null && workingStates.includes(state.state);

export const isPresent = async (sql: Sql, { token }: Session): Promise<boolean> =>
  (await readSession(sql))?.token === token;

const baseState = (state: SyncState): SyncStateName =>
  state.is_joined === 1 ? 'active' : 'join_question';

export async function markWorking(context: SyncContext, session: Session): Promise<void> {
  await context.database.write(async (sql) => {
    if (!(await isPresent(sql, session))) return;
    const state = await readState(sql);
    if (isWorking(state) && state.state !== baseState(state)) {
      await updateState(sql, { state: baseState(state) });
    }
  });
}

const stateAfter: Readonly<Record<string, SyncStateName>> = {
  copy_replaced: 'copy_replaced',
  update_needed: 'update_needed',
  list_problem: 'list_problem',
  fork: 'list_problem',
  own_change_damaged: 'list_problem',
};

export async function keepRefusal(
  { database }: SyncContext,
  { token }: Session,
  error: unknown,
): Promise<void> {
  if (!(error instanceof SyncError)) return;
  const reason = error.sessionEnd;
  await database.write(async (sql) => {
    if (reason) {
      const { changes } = await sql.run(
        `UPDATE account SET session = NULL, end_reason = ?, deletion_choice = NULL
         WHERE session = ? AND (? <> 'account_deleted' OR deletion_choice IS NULL)`,
        [reason, token, reason],
      );
      if (changes === 0) return;
    }
    if (reason === 'phone_removed' || error.code === 'phone_removed') return forgetCopy(sql);
    const state = await readState(sql);
    const next = reason
      ? reason === 'account_deleted'
        ? 'signed_out'
        : 'sign_in_again'
      : stateAfter[error.code];
    if (next && isWorking(state)) await updateState(sql, { state: next });
  });
}

export async function withSession<Result>(
  context: SyncContext,
  task: (session: Session) => Promise<Result>,
): Promise<Result> {
  const session = await requireSession(context);
  try {
    return await task(session);
  } catch (error) {
    await keepRefusal(context, session, error);
    throw error;
  }
}
