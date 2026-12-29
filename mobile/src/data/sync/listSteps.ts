import type { ChainEnd, ChainEnds } from '@/data/crypto/checkpoints';
import type { ListEntry, SignedEntry } from '@/data/crypto/phoneList';
import type { Sql } from '@/data/database/types';
import type { Session } from '@/data/server/sendRequest';
import { idToText } from './base64';
import { bodyOfEntry, connectSession, refreshList } from './listSync';
import { withSession } from './sessionState';
import { toPermission } from './syncAnswers';
import { sendSyncRequest, SyncError } from './syncRequest';
import type { SyncContext } from './syncState';
import { takeTurn } from './turns';

export const MAX_STEP_TRIES = 3;

export type PasswordPurpose = 'add_phone' | 'new_keys' | 'delete_copy' | 'delete_account';

interface PasswordCheck {
  readonly password: string;
  readonly purpose: PasswordPurpose;
  readonly phoneId?: string;
}

const phonePurposes: readonly PasswordPurpose[] = ['add_phone', 'new_keys'];

export function checkPassword(
  context: SyncContext,
  { password, purpose, phoneId }: PasswordCheck,
): Promise<string> {
  return takeTurn(context, () =>
    withSession(context, async (session) => {
      if (phonePurposes.includes(purpose)) await connectSession(context, session);
      return toPermission(
        await sendSyncRequest(session, {
          method: 'POST',
          path: '/v1/password-checks',
          body: { password, purpose, ...(phoneId && { phone_id: idToText(phoneId) }) },
        }),
      );
    }),
  );
}

export async function readChainEnds(sql: Sql, ownPhone: string): Promise<ChainEnds> {
  const ends = await sql.all<ChainEnd & { phone: string }>(
    `SELECT phone_id AS phone, max(number) AS number, hash FROM sync_chain
     WHERE phone_id <> ? GROUP BY phone_id
     UNION ALL
     SELECT ?, number, hash FROM (
       SELECT number, hash FROM sync_sent WHERE state = 'confirmed' ORDER BY number DESC LIMIT 1
     )`,
    [ownPhone, ownPhone],
  );
  return new Map(ends.map(({ phone, number, hash }) => [phone, { number, hash }]));
}

export function newestOf(list: readonly ListEntry[]): ListEntry {
  const newest = list.at(-1);
  if (!newest) throw new SyncError('list_problem');
  return newest;
}

export async function postEntry(
  session: Session,
  signed: SignedEntry,
  { body, permission }: { body?: object; permission?: string } = {},
): Promise<void> {
  await sendSyncRequest(session, {
    method: 'POST',
    path: '/v1/copy/keys',
    body: { entries: [bodyOfEntry(signed)], ...body },
    permission,
  });
}

export async function tryRefresh(context: SyncContext, session: Session): Promise<boolean> {
  try {
    await refreshList(context, session);
    return true;
  } catch (error) {
    if (error instanceof SyncError && error.isUncertain) return false;
    throw error;
  }
}
