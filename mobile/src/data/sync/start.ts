import { startList } from '@/data/crypto/changeList';
import { newId } from '@/data/crypto/native';
import { recoveryKeys } from '@/data/crypto/recoveryCode';
import type { Bytes } from '@/data/crypto/bytes';
import type { Session } from '@/data/server/sendRequest';
import { askCode, checkAnswer, type CodeAnswer, type CodeQuestion } from './codeQuestion';
import { startWithOwnRecords } from './join';
import { bodyOfEntry, keyBoxesOf, saveEntries } from './listSync';
import { forgetCopy, withSession } from './sessionState';
import { toAccount } from './syncAnswers';
import { hasCode, sendSyncRequest, SyncError } from './syncRequest';
import {
  phoneKeysOf,
  readAccess,
  readIdentity,
  readSignedList,
  readState,
  requireState,
  saveDataKeys,
  updateState,
  type SyncContext,
} from './syncState';
import { beginState } from './phoneState';
import { takeTurn } from './turns';

export type CopyCheck = 'no_copy' | 'locked' | 'open';

export function checkCopy(context: SyncContext): Promise<CopyCheck> {
  return withSession(context, async (session) => {
    const { copyId } = toAccount(
      await sendSyncRequest(session, { method: 'GET', path: '/v1/account' }),
    );
    const state = await readState(context.database);
    const isOpen = state !== null && !['locked', 'code_not_stored'].includes(state.state);
    if (isOpen && state.copy_id !== null && (copyId === null || copyId === state.copy_id)) {
      return 'open';
    }
    return copyId === null ? 'no_copy' : 'locked';
  });
}

export function prepareStart(context: SyncContext, phoneName: string): Promise<CodeQuestion> {
  return takeTurn(context, () =>
    withSession(context, async () => {
      await context.database.write(async (sql) => {
        const state = await readState(sql);
        if (state?.state === 'code_not_stored') return;
        await beginState(sql, context, { state: 'code_not_stored', phoneName, copy: newId() });
      });
      return askCode(context);
    }),
  );
}

export function finishStart(context: SyncContext, answer: CodeAnswer): Promise<void> {
  return takeTurn(context, () =>
    withSession(context, async (session) => {
      const { state } = await requireState(context.database);
      if (state !== 'code_not_stored') throw new SyncError('sync_started');
      const code = await checkAnswer(context, answer);
      await makeList(context, code);
      await sendStart(context, session);
      await context.database.write(async (sql) => {
        await updateState(sql, { code: null });
        await startWithOwnRecords(sql, context);
      });
    }),
  );
}

async function makeList(context: SyncContext, code: Bytes) {
  const { database } = context;
  if ((await readSignedList(database)).length > 0) return;
  const own = await readIdentity(database);
  const phone = phoneKeysOf(await requireState(database));
  const started = await startList(own, phone, recoveryKeys(code, own));
  if (started.code !== 'ok') throw new SyncError('list_problem');
  const { list, dataKeys, signed } = started;
  await database.write((sql) => saveDataKeys(sql, dataKeys));
  await saveEntries(context, { own, list, dataKeys, phone }, [signed]);
}

async function sendStart(context: SyncContext, session: Session) {
  const { database } = context;
  try {
    await sendSyncRequest(session, {
      method: 'POST',
      path: '/v1/copy',
      body: {
        entries: (await readSignedList(database)).map(bodyOfEntry),
        ...(await keyBoxesOf(await readAccess(database))),
      },
    });
  } catch (error) {
    if (hasCode(error, 'copy_exists', 'copy_deleted', 'newer_list_needed')) {
      await database.write(forgetCopy);
    }
    throw error;
  }
}
