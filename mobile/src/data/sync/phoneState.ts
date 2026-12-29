import { toHex } from '@/data/crypto/bytes';
import { newPhoneKeys } from '@/data/crypto/keys';
import type { Sql } from '@/data/database/types';
import { forgetCopy } from './sessionState';
import { SyncError } from './syncRequest';
import { readState, type SyncContext, type SyncStateName } from './syncState';

const MAX_NAME = 50;
const startStates: readonly SyncStateName[] = ['stopped', 'copy_replaced', 'locked'];

const cleanPhoneName = (name: string) => {
  const short = Array.from(name.trim()).slice(0, MAX_NAME).join('').trim();
  return short === '' ? 'Android' : short;
};

export async function beginState(
  sql: Sql,
  { isEncrypted }: SyncContext,
  { state, phoneName, copy }: { state: SyncStateName; phoneName: string; copy: string | null },
): Promise<void> {
  if (!isEncrypted) throw new SyncError('encryption_missing');
  const present = await readState(sql);
  if (present && !startStates.includes(present.state)) throw new SyncError('sync_started');
  await replaceState(sql, { state, phoneName, copy });
}

export async function replaceState(
  sql: Sql,
  { state, phoneName, copy }: { state: SyncStateName; phoneName: string; copy: string | null },
): Promise<void> {
  await forgetCopy(sql);
  const { id, signSecret, boxSecret } = newPhoneKeys();
  await sql.run(
    `INSERT INTO sync_state (id, state, copy_id, phone_id, phone_name, sign_secret, box_secret)
     VALUES (1, ?, ?, ?, ?, ?, ?)`,
    [state, copy, id, cleanPhoneName(phoneName), toHex(signSecret), toHex(boxSecret)],
  );
}
