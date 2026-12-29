import { hasPhone } from '@/data/crypto/checkpoints';
import { approveJoin, readJoinQr, type JoinRequest, type QrRefusal } from '@/data/crypto/joinByQr';
import type { Session } from '@/data/server/sendRequest';
import { idToText, toBase64 } from './base64';
import { bodyOfBoxes, saveEntries } from './listSync';
import { MAX_STEP_TRIES, newestOf, postEntry, readChainEnds, tryRefresh } from './listSteps';
import { withSession } from './sessionState';
import { completeSync } from './syncNow';
import { hasCode, SyncError } from './syncRequest';
import { readAccess, readList, readState, type SyncContext } from './syncState';
import { takeTurn } from './turns';

export interface PhoneOnList {
  readonly id: string;
  readonly name: string | null;
  readonly isThisPhone: boolean;
}

export async function listPhones({ database }: SyncContext): Promise<PhoneOnList[]> {
  const state = await readState(database);
  const phones = (await readList(database)).at(-1)?.phones ?? [];
  const names = await database.all<{ id: string; name: string | null }>(
    'SELECT phone_id AS id, name FROM sync_phones',
  );
  return phones.map(({ id }) => ({
    id,
    name: names.find((phone) => phone.id === id)?.name ?? null,
    isThisPhone: id === state?.phone_id,
  }));
}

export async function readPhoneQr(
  { database }: SyncContext,
  text: string,
): Promise<{ code: 'ok'; request: JoinRequest } | { code: QrRefusal }> {
  const { own, list } = await readAccess(database);
  return readJoinQr(text, own, list);
}

export function approvePhone(
  context: SyncContext,
  request: JoinRequest,
  permission: string,
): Promise<void> {
  return takeTurn(context, () =>
    withSession(context, async (session) => {
      for (let attempt = 1; ; attempt += 1) {
        await completeSync(context, session);
        try {
          return await tryApprove(context, session, request, permission);
        } catch (error) {
          const isOld = hasCode(error, 'checkpoint_old', 'order_bad');
          if (attempt === MAX_STEP_TRIES || !isOld) throw error;
        }
      }
    }),
  );
}

async function tryApprove(
  context: SyncContext,
  session: Session,
  request: JoinRequest,
  permission: string,
) {
  const { database } = context;
  const access = await readAccess(database);
  const isAdded = async () => hasPhone(newestOf(await readList(database)), request.phone.id);
  if (await isAdded()) return;
  const { phone } = access;
  const chainEnds = await readChainEnds(database, phone.id);
  const approved = await approveJoin(access, request, { phone, chainEnds });
  if (approved.code !== 'ok') throw new SyncError('list_problem');
  const { signed, list, keyBox, approval } = approved;
  const body = {
    ...bodyOfBoxes([keyBox]),
    join_id: idToText(request.id),
    approval: toBase64(approval),
  };
  try {
    await postEntry(session, signed, { body, permission });
  } catch (error) {
    if (!(error instanceof SyncError) || !error.isUncertain) throw error;
    if ((await tryRefresh(context, session)) && (await isAdded())) return;
    throw error;
  }
  await saveEntries(context, { ...access, list }, [signed]);
}
