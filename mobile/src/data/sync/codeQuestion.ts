import { fromHex, toHex, type Bytes } from '@/data/crypto/bytes';
import { randomBytes } from '@/data/crypto/native';
import { newRecoveryCode, showRecoveryCode } from '@/data/crypto/recoveryCode';
import { chooseGroups, groupsMatch, type GroupPair } from '@/domain/sync/recoveryCode';
import { SyncError } from './syncRequest';
import { requireState, updateState, type SyncContext } from './syncState';

export interface CodeQuestion {
  readonly code: string;
  readonly asked: GroupPair;
}

export interface CodeAnswer {
  readonly asked: GroupPair;
  readonly typed: readonly string[];
}

const newQuestion = (code: Bytes): CodeQuestion => ({
  code: showRecoveryCode(code),
  asked: chooseGroups(randomBytes(1)[0] ?? 0),
});

export async function askCode({ database }: SyncContext): Promise<CodeQuestion> {
  const { code: saved } = await requireState(database);
  const code = saved ? fromHex(saved) : newRecoveryCode();
  if (!saved) await database.write((sql) => updateState(sql, { code: toHex(code) }));
  return newQuestion(code);
}

export async function checkAnswer(
  { database }: SyncContext,
  { asked, typed }: CodeAnswer,
): Promise<Bytes> {
  const { code } = await requireState(database);
  if (!code) throw new SyncError('code_missing');
  const bytes = fromHex(code);
  if (!groupsMatch(showRecoveryCode(bytes), asked, typed)) throw new SyncError('groups_wrong');
  return bytes;
}
