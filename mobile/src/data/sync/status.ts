import type { Sql } from '@/data/database/types';
import type { SessionEndReason } from '@/data/server/serverError';
import { listBillQuestionItems, type BillQuestionItem } from './billQuestions';
import { listBudgetQuestionItems } from './budgetQuestions';
import { countUnsent, hasUnsentWarning, type ItemRef } from './outbox';
import type { ProblemKind } from './problems';
import { listQuestionItems } from './questions';
import { isOfOtherAccount } from './sessionState';
import {
  readSession,
  readState,
  type SyncContext,
  type SyncState,
  type SyncStateName,
} from './syncState';

export type SyncStatusState = SyncStateName | 'not_started' | 'phone_removed';
export type ShownProblemKind = Exclude<ProblemKind, 'waiting' | 'newer'>;
export type NoticeKind = 'phone_added' | 'phone_removed' | 'code_replaced' | 'wallet_activated';

export interface SyncProblem {
  readonly kind: ShownProblemKind;
  readonly phoneName: string | null;
  readonly count: number;
  readonly item: ItemRef | null;
}

export interface SyncNotice {
  readonly id: string;
  readonly kind: NoticeKind;
  readonly name: string | null;
  readonly madeAt: number;
}

export interface SyncStatus {
  readonly state: SyncStatusState;
  readonly lastSyncAt: number | null;
  readonly unsentCount: number;
  readonly isWarningUnsent: boolean;
  readonly questions: readonly ItemRef[];
  readonly budgetQuestions: readonly ItemRef[];
  readonly billQuestions: readonly BillQuestionItem[];
  readonly problems: readonly SyncProblem[];
  readonly notices: readonly SyncNotice[];
}

type StatusContext = Pick<SyncContext, 'database'>;

export async function getSyncStatus(context: StatusContext): Promise<SyncStatus> {
  const { database } = context;
  const row = await readState(database);
  const state = await findState(database, row);
  const isStarted = state !== 'not_started';
  return {
    state,
    lastSyncAt: (isStarted && row?.synced_at) || null,
    unsentCount: isStarted ? await countUnsent(database) : 0,
    isWarningUnsent: isStarted && (await hasUnsentWarning(database)),
    questions: await listQuestionItems(context),
    budgetQuestions: await listBudgetQuestionItems(database),
    billQuestions: await listBillQuestionItems(database),
    problems: await listProblems(database),
    notices: await listNotices(database),
  };
}

async function findState(sql: Sql, row: SyncState | null): Promise<SyncStatusState> {
  const session = await readSession(sql);
  if (session) {
    if (!row || (await isOfOtherAccount(sql, session))) return 'not_started';
    if (row.state !== 'sign_in_again' && row.state !== 'signed_out') return row.state;
    return row.is_joined === 1 ? 'active' : 'join_question';
  }
  const account = await sql.first<{ reason: SessionEndReason }>(
    'SELECT end_reason AS reason FROM account',
  );
  if (account?.reason === 'phone_removed') return 'phone_removed';
  if (account && account.reason !== 'account_deleted') return 'sign_in_again';
  return row || account ? 'signed_out' : 'not_started';
}

async function listProblems(sql: Sql): Promise<SyncProblem[]> {
  const rows = await sql.all<{
    kind: ShownProblemKind;
    phoneName: string | null;
    count: number;
    type: ItemRef['type'] | null;
    itemId: string | null;
  }>(
    `SELECT kind, name AS phoneName, count(*) AS count, type, item_id AS itemId
     FROM sync_problems LEFT JOIN sync_phones USING (phone_id)
     WHERE kind NOT IN ('waiting', 'newer')
     GROUP BY kind, phone_id, type, item_id ORDER BY min(found_at), min(sync_problems.id)`,
  );
  return rows.map(({ type, itemId, ...problem }) => ({
    ...problem,
    item: type && itemId ? { type, id: itemId } : null,
  }));
}

const listNotices = (sql: Sql): Promise<SyncNotice[]> =>
  sql.all<SyncNotice>(
    `SELECT n.id, n.kind, coalesce(p.name, w.name) AS name, n.made_at AS madeAt
     FROM sync_notices n
     LEFT JOIN sync_phones p ON p.phone_id = n.subject_id
     LEFT JOIN wallets w ON w.id = n.subject_id AND n.kind = 'wallet_activated'
     ORDER BY n.made_at DESC, n.id`,
  );

export async function closeNotices(
  { database }: StatusContext,
  ids: readonly string[],
): Promise<void> {
  await database.write((sql) =>
    sql.run('DELETE FROM sync_notices WHERE id IN (SELECT value FROM json_each(?))', [
      JSON.stringify(ids),
    ]),
  );
}
