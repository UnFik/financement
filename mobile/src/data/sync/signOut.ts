import { leaveList } from '@/data/crypto/changeList';
import type { DataContext } from '@/data/context';
import type { Database, Sql } from '@/data/database/types';
import { dropLaterSession, saveLaterSession, toLaterSession } from './laterSessions';
import { MAX_STEP_TRIES, postEntry, readChainEnds } from './listSteps';
import { connectSession, refreshList } from './listSync';
import { replaceState } from './phoneState';
import { receivePages } from './receivePages';
import { withSession } from './sessionState';
import { hasCode, sendSyncRequest, SyncError, type SyncSession } from './syncRequest';
import { readAccess, readSession, readState, type SyncContext } from './syncState';
import { takeTurn } from './turns';

const LEAVE_LIMIT = 10_000;

export async function keepAndSignOut({ database }: SyncContext): Promise<void> {
  await database.write(async (sql) => {
    const session = await readSession(sql);
    if (session) await saveLaterSession(sql, toLaterSession(session));
    await sql.run('DELETE FROM account');
  });
}

interface NewData {
  readonly context: DataContext;
  readonly deleteOld: () => Promise<void>;
}

export function deleteAndSignOut<Opened extends NewData>(
  context: SyncContext,
  replace: () => Promise<Opened>,
): Promise<Opened> {
  const { database } = context;
  return takeTurn(context, async () => {
    const session = await readSession(database);
    const opened = await replace();
    const next = opened.context.database;
    const steps = [
      () => moveLaterSessions(database, next),
      () => endSessionOn(context, next, session),
      () => database.write(eraseAll),
      () => database.close(),
      () => opened.deleteOld(),
    ];
    for (const step of steps) await step().catch(() => undefined);
    return opened;
  });
}

async function endSessionOn(context: SyncContext, next: Database, session: SyncSession | null) {
  if (!session) return;
  await next.write((sql) => saveLaterSession(sql, toLaterSession(session)));
  await leave(context, { ...session, timeLimit: LEAVE_LIMIT });
  await dropLaterSession(next, session);
}

async function moveLaterSessions(database: Database, next: Database) {
  const rows = await database.all<{ session: string; account_id: string; address: string }>(
    'SELECT session, account_id, address FROM sync_sign_outs',
  );
  await next.write(async (sql) => {
    for (const { session: token, account_id: accountId, address } of rows) {
      await saveLaterSession(sql, { token, accountId, address });
    }
  });
}

async function leave(context: SyncContext, session: SyncSession) {
  const { database } = context;
  for (let attempt = 1; ; attempt += 1) {
    await connectSession(context, session);
    await refreshList(context, session);
    await receivePages(context, session);
    const { own, list, phone } = await readAccess(database);
    const left = leaveList(own, list, phone, await readChainEnds(database, phone.id));
    if (left.code !== 'ok') throw new SyncError('list_problem');
    try {
      return await postEntry(session, left.signed);
    } catch (error) {
      const isLate = hasCode(error, 'order_bad', 'checkpoint_old');
      if (!isLate || attempt === MAX_STEP_TRIES) throw error;
    }
  }
}

async function eraseAll(sql: Sql) {
  await sql.run('PRAGMA secure_delete = ON');
  await sql.run('PRAGMA defer_foreign_keys = ON');
  const tables = await sql.all<{ name: string }>(
    `SELECT name FROM sqlite_master
     WHERE type = 'table' AND name NOT LIKE 'sqlite~_%' ESCAPE '~'`,
  );
  for (const { name } of tables) await sql.run(`DELETE FROM "${name}"`);
}

export function stopSync(context: SyncContext, permission: string): Promise<void> {
  const { database } = context;
  return takeTurn(context, () =>
    withSession(context, async (session) => {
      await sendSyncRequest(session, { method: 'DELETE', path: '/v1/copy', permission });
      await database.write(async (sql) => {
        const state = await readState(sql);
        if (!state) return;
        await replaceState(sql, { state: 'stopped', phoneName: state.phone_name, copy: null });
      });
    }),
  );
}
