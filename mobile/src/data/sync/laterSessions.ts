import type { Sql } from '@/data/database/types';
import type { Session } from '@/data/server/sendRequest';
import { SERVER_ADDRESS, sendSyncRequest, SyncError } from './syncRequest';
import type { SyncContext } from './syncState';

export interface LaterSession extends Session {
  readonly address: string;
}

export const toLaterSession = (session: Session): LaterSession => ({
  ...session,
  address: SERVER_ADDRESS,
});

export async function saveLaterSession(sql: Sql, later: LaterSession): Promise<void> {
  await sql.run(
    'INSERT OR IGNORE INTO sync_sign_outs (session, account_id, address) VALUES (?, ?, ?)',
    [later.token, later.accountId, later.address],
  );
}

export const dropLaterSession = (sql: Sql, { token }: Session) =>
  sql.run('DELETE FROM sync_sign_outs WHERE session = ?', [token]);

export async function endLaterSessions({ database }: Pick<SyncContext, 'database'>) {
  const rows = await database.all<{ session: string; account_id: string; address: string }>(
    'SELECT session, account_id, address FROM sync_sign_outs',
  );
  for (const { session: token, account_id: accountId, address } of rows) {
    if (await isEnded({ token, accountId, address })) {
      await dropLaterSession(database, { token, accountId });
    }
  }
}

async function isEnded({ address, ...session }: LaterSession) {
  try {
    await sendSyncRequest(session, { method: 'DELETE', path: '/v1/sessions/current', address });
    return true;
  } catch (error) {
    return error instanceof SyncError && !error.isUncertain && error.waitSeconds === null;
  }
}
