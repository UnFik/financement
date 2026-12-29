import type { BuiltInNames } from '@/data/categories/builtInCategories';
import type { DataContext } from '@/data/context';
import { fromHex, toHex, type Bytes } from '@/data/crypto/bytes';
import type { CopyIdentity, DataKeys, PhoneKeys } from '@/data/crypto/keys';
import { decodeEntry, type ListEntry, type SignedEntry } from '@/data/crypto/phoneList';
import type { Sql, SqlValue } from '@/data/database/types';
import type { Session } from '@/data/server/sendRequest';
import { fromBase64, textToId, toBase64 } from './base64';
import { SyncError } from './syncRequest';

export interface SyncContext extends DataContext {
  readonly builtInNames: BuiltInNames;
  readonly isEncrypted: boolean;
}

export type SyncStateName =
  | 'signed_out'
  | 'code_not_stored'
  | 'locked'
  | 'join_question'
  | 'active'
  | 'stopped'
  | 'copy_replaced'
  | 'sign_in_again'
  | 'update_needed'
  | 'list_problem';

interface StateRow {
  state: SyncStateName;
  copy_id: string | null;
  phone_id: string;
  phone_name: string;
  sign_secret: string;
  box_secret: string;
  code: string | null;
  join_id: string | null;
  join_secret: string | null;
  session_check: string | null;
  is_joined: number;
  generation: string | null;
  last_place: number;
  next_number: number;
  synced_at: number | null;
}

export type SyncState = Readonly<StateRow>;

export interface CopyAccess {
  readonly own: CopyIdentity;
  readonly list: readonly ListEntry[];
  readonly dataKeys: DataKeys;
  readonly phone: PhoneKeys;
}

export const readState = (sql: Sql): Promise<SyncState | null> =>
  sql.first<StateRow>('SELECT * FROM sync_state');

export async function requireState(sql: Sql): Promise<SyncState> {
  const state = await readState(sql);
  if (!state) throw new SyncError('sync_not_started');
  return state;
}

export async function updateState(sql: Sql, values: Partial<StateRow>): Promise<void> {
  const names = Object.keys(values);
  await sql.run(
    `UPDATE sync_state SET ${names.map((name) => `${name} = ?`).join(', ')}`,
    Object.values(values) as SqlValue[],
  );
}

export const phoneKeysOf = (state: SyncState): PhoneKeys => ({
  id: state.phone_id,
  signSecret: fromHex(state.sign_secret),
  boxSecret: fromHex(state.box_secret),
});

export async function readSession(sql: Sql): Promise<Session | null> {
  const row = await sql.first<{ account_id: string; session: string | null }>(
    'SELECT account_id, session FROM account',
  );
  return row?.session ? { accountId: row.account_id, token: row.session } : null;
}

export async function readIdentity(sql: Sql): Promise<CopyIdentity> {
  const { copy_id: copy } = await requireState(sql);
  const account = await sql.first<{ account_id: string }>('SELECT account_id FROM account');
  if (!copy || !account) throw new SyncError('sync_not_started');
  return { account: textToId(account.account_id), copy };
}

export async function readSignedList(sql: Sql): Promise<SignedEntry[]> {
  const rows = await sql.all<{ entry: string; signature: string; code_signature: string | null }>(
    'SELECT entry, signature, code_signature FROM sync_list ORDER BY number',
  );
  return rows.map(({ entry, signature, code_signature: code }) => ({
    entry: fromBase64(entry),
    signature: fromBase64(signature),
    codeSignature: code === null ? null : fromBase64(code),
  }));
}

export async function readList(sql: Sql): Promise<ListEntry[]> {
  return (await readSignedList(sql)).flatMap(({ entry }) => decodeEntry(entry) ?? []);
}

export async function saveEntry(
  sql: Sql,
  number: number,
  { entry, signature, codeSignature }: SignedEntry,
): Promise<void> {
  await sql.run(
    'INSERT INTO sync_list (number, entry, signature, code_signature) VALUES (?, ?, ?, ?)',
    [number, toBase64(entry), toBase64(signature), codeSignature && toBase64(codeSignature)],
  );
}

export async function readDataKeys(sql: Sql): Promise<Map<number, Bytes>> {
  const rows = await sql.all<{ number: number; data_key: string }>(
    'SELECT number, data_key FROM sync_keys',
  );
  return new Map(rows.map(({ number, data_key: key }) => [number, fromHex(key)]));
}

export async function saveDataKeys(sql: Sql, dataKeys: DataKeys): Promise<void> {
  for (const [number, key] of dataKeys) {
    await sql.run('INSERT OR IGNORE INTO sync_keys (number, data_key) VALUES (?, ?)', [
      number,
      toHex(key),
    ]);
  }
}

export async function readAccess(sql: Sql): Promise<CopyAccess> {
  const state = await requireState(sql);
  return {
    own: await readIdentity(sql),
    list: await readList(sql),
    dataKeys: await readDataKeys(sql),
    phone: phoneKeysOf(state),
  };
}
