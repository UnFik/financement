import { addBuiltInCategories } from '@/data/categories/categoryRepository';
import type { DataContext } from '@/data/context';
import { createQueue } from '@/data/database/queue';
import type { Database, Sql } from '@/data/database/types';
import { readLaterSessions, saveLaterSession } from '@/data/sync/laterSessions';
import { removeOldDatabase } from '@/data/sync/oldDatabase';
import { takeTurn } from '@/data/sync/turns';
import { DomainError } from '@/domain/errors';
import {
  requestAccount,
  requestDeletion,
  requestDeletionPermission,
  requestNewAccount,
  requestProofLink,
  requestSignIn,
  requestSignOutEverywhere,
  type Credentials,
  type SignedInAccount,
} from './accountRequests';
import type { Session } from './sendRequest';
import { ServerError, sessionEndOf, type SessionEndReason } from './serverError';

export type DeletionChoice = 'keep' | 'delete';

export interface Account {
  readonly email: string;
  readonly isEmailProved: boolean;
  readonly endReason: SessionEndReason | null;
  readonly deletionChoice: DeletionChoice | null;
}

export interface AccountDeletion {
  readonly permission: string;
  readonly choice: DeletionChoice;
}

export type ReplaceData = (
  fill: (database: Database) => Promise<void>,
) => Promise<{ readonly deleteOld: () => Promise<void> }>;

export type AccountCheck = 'no_session' | 'waits_for_proof' | 'signed_in' | 'ended';

interface AccountRow {
  account_id: string;
  email: string;
  email_proved: number;
  session: string | null;
  end_reason: SessionEndReason | null;
  deletion_choice: DeletionChoice | null;
}

const checks = createQueue();

const readRow = (sql: Sql) => sql.first<AccountRow>('SELECT * FROM account');

export async function getAccount({ database }: DataContext): Promise<Account | null> {
  const row = await readRow(database);
  return (
    row && {
      email: row.email,
      isEmailProved: row.email_proved === 1,
      endReason: row.end_reason,
      deletionChoice: row.deletion_choice,
    }
  );
}

export async function countRecords({ database }: DataContext): Promise<number> {
  const row = await database.first<{ total: number }>(
    'SELECT count(*) AS total FROM records WHERE deleted_at IS NULL AND transfer_id IS NULL',
  );
  return row?.total ?? 0;
}

function saveSession({ database }: DataContext, account: SignedInAccount): Promise<void> {
  return database.write(async (sql) => {
    await sql.run('DELETE FROM account');
    await sql.run(
      `INSERT INTO account (id, account_id, email, email_proved, session)
       VALUES (1, ?, ?, ?, ?)`,
      [account.accountId, account.email, Number(account.isEmailProved), account.token],
    );
  });
}

export async function makeAccount(context: DataContext, credentials: Credentials): Promise<void> {
  await saveSession(context, await requestNewAccount(credentials));
}

export async function signIn(context: DataContext, credentials: Credentials): Promise<void> {
  await saveSession(context, await requestSignIn(credentials));
}

async function readSession({ database }: DataContext): Promise<Session | null> {
  const row = await readRow(database);
  return row?.session ? { accountId: row.account_id, token: row.session } : null;
}

async function endSession(
  { database }: DataContext,
  { token }: Session,
  reason: SessionEndReason,
): Promise<void> {
  await database.run(
    `UPDATE account SET session = NULL, end_reason = ?, deletion_choice = NULL
     WHERE session = ? AND (? <> 'account_deleted' OR deletion_choice IS NULL)`,
    [reason, token, reason],
  );
}

async function withSession<Result>(
  context: DataContext,
  request: (session: Session) => Promise<Result>,
): Promise<Result> {
  const session = await readSession(context);
  if (!session) throw new ServerError('session_ended');
  try {
    return await request(session);
  } catch (error) {
    const reason = sessionEndOf(error);
    if (reason) await endSession(context, session, reason);
    throw error;
  }
}

export const sendProofLink = (context: DataContext): Promise<void> =>
  withSession(context, async (session) => {
    try {
      await requestProofLink(session);
    } catch (error) {
      if (!(error instanceof ServerError) || error.code !== 'email_proved') throw error;
      await context.database.run('UPDATE account SET email_proved = 1 WHERE session = ?', [
        session.token,
      ]);
    }
  });

export const checkPasswordForDeletion = (context: DataContext, password: string): Promise<string> =>
  withSession(context, (session) => requestDeletionPermission(session, password));

export function signOutEverywhere(context: DataContext): Promise<void> {
  return checks.add(async () => {
    try {
      await withSession(context, async (session) => {
        await requestSignOutEverywhere(session);
        await endSession(context, session, 'signed_out_everywhere');
      });
    } catch (error) {
      if (!sessionEndOf(error)) throw error;
    }
  });
}

const setChoice = ({ database }: DataContext, { token }: Session, choice: DeletionChoice | null) =>
  database.run('UPDATE account SET deletion_choice = ? WHERE session = ?', [choice, token]);

async function removeAllRecords(sql: Sql): Promise<void> {
  await sql.run('PRAGMA defer_foreign_keys = ON');
  const tables = await sql.all<{ name: string }>(
    `SELECT name FROM sqlite_master
     WHERE type = 'table' AND name NOT LIKE 'sqlite~_%' ESCAPE '~' AND name <> 'account'`,
  );
  for (const { name } of tables) await sql.run(`DELETE FROM "${name}"`);
}

function moveToNewDatabase(
  context: DataContext,
  { token }: Session,
  replace: ReplaceData,
): Promise<void> {
  const { database } = context;
  return takeTurn(context, async () => {
    const replaced = await database.write(async (sql) => {
      const row = await readRow(sql);
      if (row?.session !== token) return null;
      const sessions = await readLaterSessions(sql);
      return replace((next) =>
        next.write(async (to) => {
          await to.run(
            `INSERT INTO account
              (id, account_id, email, email_proved, end_reason, deletion_choice)
             VALUES (1, ?, ?, ?, 'account_deleted', 'delete')`,
            [row.account_id, row.email, row.email_proved],
          );
          for (const later of sessions) await saveLaterSession(to, later);
        }),
      );
    });
    if (replaced) await removeOldDatabase(database, replaced.deleteOld);
  });
}

const isWithoutEncryption = (error: unknown) =>
  error instanceof DomainError && error.code === 'encryption_missing';

async function completeDeletion(
  context: DataContext,
  session: Session,
  choice: DeletionChoice | null,
  replace?: ReplaceData,
): Promise<void> {
  if (choice === 'delete' && replace) {
    try {
      return await moveToNewDatabase(context, session, replace);
    } catch (error) {
      if (!isWithoutEncryption(error)) throw error;
    }
  }
  await completeInPlace(context, session, choice);
}

async function completeInPlace(
  context: DataContext,
  { token }: Session,
  choice: DeletionChoice | null,
): Promise<void> {
  const removes = await context.database.write(async (sql) => {
    const { changes } = await sql.run(
      `UPDATE account SET session = NULL, end_reason = 'account_deleted', deletion_choice = ?
       WHERE session = ?`,
      [choice, token],
    );
    if (changes === 0 || choice !== 'delete') return false;
    await removeAllRecords(sql);
    return true;
  });
  if (removes) await addBuiltInCategories(context);
}

export function deleteAccount(
  context: DataContext,
  { permission, choice }: AccountDeletion,
  replace?: ReplaceData,
): Promise<void> {
  return checks.add(async () => {
    const session = await readSession(context);
    if (!session) throw new ServerError('session_ended');
    try {
      await requestAccount(session);
      await setChoice(context, session, choice);
      await requestDeletion(session, permission);
    } catch (error) {
      const reason = sessionEndOf(error);
      if (reason !== 'account_deleted') {
        if (reason) await endSession(context, session, reason);
        else if (error instanceof ServerError && !error.isUncertain) {
          await setChoice(context, session, null);
        }
        throw error;
      }
    }
    await completeDeletion(context, session, choice, replace);
  });
}

export function checkAccount(context: DataContext, replace?: ReplaceData): Promise<AccountCheck> {
  return checks.add(async () => {
    const row = await readRow(context.database);
    if (!row?.session) return row?.end_reason === 'account_deleted' ? 'ended' : 'no_session';
    const session = { accountId: row.account_id, token: row.session };
    try {
      const { email, isEmailProved } = await requestAccount(session);
      await context.database.run(
        `UPDATE account SET email = ?, email_proved = ?, deletion_choice = NULL
         WHERE session = ?`,
        [email, Number(isEmailProved), session.token],
      );
      return isEmailProved ? 'signed_in' : 'waits_for_proof';
    } catch (error) {
      const reason = sessionEndOf(error);
      if (!reason) throw error;
      if (reason === 'account_deleted') {
        await completeDeletion(context, session, row.deletion_choice, replace);
      } else await endSession(context, session, reason);
      return 'ended';
    }
  });
}

export async function forgetDeletedAccount({ database }: DataContext): Promise<void> {
  await database.run("DELETE FROM account WHERE end_reason = 'account_deleted'");
}
