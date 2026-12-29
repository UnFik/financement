import type { Bytes } from '@/data/crypto/bytes';
import { fromHex } from '@/data/crypto/bytes';
import { replaceKeys } from '@/data/crypto/changeList';
import { hasPhone } from '@/data/crypto/checkpoints';
import { isCurrentCode, recoveryKeys } from '@/data/crypto/recoveryCode';
import type { Session } from '@/data/server/sendRequest';
import { toBase64 } from './base64';
import { askCode, checkAnswer, type CodeAnswer, type CodeQuestion } from './codeQuestion';
import { bodyOfBoxes, refreshList, saveEntries } from './listSync';
import { MAX_STEP_TRIES, newestOf, postEntry, readChainEnds, tryRefresh } from './listSteps';
import { withSession } from './sessionState';
import { completeSync } from './syncNow';
import { hasCode, SyncError } from './syncRequest';
import { readAccess, requireState, updateState, type SyncContext } from './syncState';
import { takeTurn } from './turns';

export type ValidCode = 'new_code' | 'old_code' | 'no_question';

export interface NewCodeStep {
  readonly answer: CodeAnswer;
  readonly permission: string;
  readonly removedPhone?: string;
}

async function isValid({ database }: SyncContext, code: Bytes) {
  const { own, list } = await readAccess(database);
  return isCurrentCode(list, recoveryKeys(code, own));
}

const forgetCode = ({ database }: SyncContext) =>
  database.write((sql) => updateState(sql, { code: null }));

async function requireActive({ database }: SyncContext) {
  const state = await requireState(database);
  if (state.state === 'code_not_stored' || state.state === 'locked') {
    throw new SyncError('sync_not_started');
  }
  return state;
}

async function settleCode(context: SyncContext, session: Session): Promise<ValidCode> {
  const { code } = await requireActive(context);
  if (!code) return 'no_question';
  await refreshList(context, session);
  const result = (await isValid(context, fromHex(code))) ? 'new_code' : 'old_code';
  await forgetCode(context);
  return result;
}

export function findValidCode(context: SyncContext): Promise<ValidCode> {
  return takeTurn(context, () => withSession(context, (session) => settleCode(context, session)));
}

export function prepareNewCode(context: SyncContext): Promise<CodeQuestion> {
  return takeTurn(context, () =>
    withSession(context, async (session) => {
      if ((await settleCode(context, session)) === 'new_code') throw new SyncError('code_replaced');
      return askCode(context);
    }),
  );
}

export function cancelNewCode(context: SyncContext): Promise<void> {
  return takeTurn(context, async () => {
    await requireActive(context);
    await forgetCode(context);
  });
}

export function saveNewCode(context: SyncContext, step: NewCodeStep): Promise<void> {
  return takeTurn(context, () =>
    withSession(context, async (session) => {
      await requireActive(context);
      const code = await checkAnswer(context, step.answer);
      for (let attempt = 1; ; attempt += 1) {
        await completeSync(context, session);
        try {
          await replaceCode(context, session, step, code);
          return await forgetCode(context);
        } catch (error) {
          if (attempt === MAX_STEP_TRIES || !hasCode(error, 'checkpoint_old')) throw error;
        }
      }
    }),
  );
}

async function replaceCode(
  context: SyncContext,
  session: Session,
  { permission, removedPhone }: NewCodeStep,
  code: Bytes,
) {
  if (await isValid(context, code)) return;
  const { database } = context;
  const access = await readAccess(database);
  const { own, list, phone } = access;
  if (removedPhone && !hasPhone(newestOf(list), removedPhone)) return stopChanged(context);
  const chainEnds = await readChainEnds(database, phone.id);
  const keys = recoveryKeys(code, own);
  const replaced = await replaceKeys(access, phone, chainEnds, keys, removedPhone);
  if (replaced.code !== 'ok') throw new SyncError('list_problem');
  const { signed, keyBoxes, oldKeyBox, dataKeys } = replaced;
  const { oldKey, newKey, box } = oldKeyBox;
  const old = { old_number: oldKey, new_number: newKey, box: toBase64(box) };
  try {
    const body = { ...bodyOfBoxes(keyBoxes), old_keys: [old] };
    await postEntry(session, signed, { body, permission });
  } catch (error) {
    if (hasCode(error, 'order_bad')) {
      await refreshList(context, session);
      return stopChanged(context);
    }
    if (!(error instanceof SyncError) || !error.isUncertain) throw error;
    if (!(await tryRefresh(context, session))) throw error;
    if (await isValid(context, code)) return;
    await forgetCode(context);
    throw new SyncError('code_not_replaced');
  }
  await saveEntries(context, { ...access, list: replaced.list, dataKeys }, [signed]);
}

async function stopChanged(context: SyncContext) {
  await forgetCode(context);
  throw new SyncError('list_changed');
}
