import {
  cancelNewCode,
  findValidCode,
  prepareNewCode,
  saveNewCode,
  type NewCodeStep,
} from '@/data/sync/newCode';
import { listPhones } from '@/data/sync/phones';
import { hasCode, SyncError } from '@/data/sync/syncRequest';
import type { SyncContext } from '@/data/sync/syncState';
import { useSyncSend, useSyncStep } from './useSyncState';

export type CodeOutcome =
  'new_code' | 'code_only' | 'old_code' | 'unsure' | 'other_change' | 'phone_gone';

async function isGone(context: SyncContext, phone?: string) {
  return phone !== undefined && (await listPhones(context)).every(({ id }) => id !== phone);
}

async function findOutcome(context: SyncContext, phone?: string): Promise<CodeOutcome> {
  try {
    if ((await findValidCode(context)) === 'new_code') return 'new_code';
    return (await isGone(context, phone)) ? 'phone_gone' : 'old_code';
  } catch (error) {
    if (error instanceof SyncError && error.isUncertain) return 'unsure';
    throw error;
  }
}

async function save(context: SyncContext, step: NewCodeStep): Promise<CodeOutcome> {
  try {
    await saveNewCode(context, step);
    return 'new_code';
  } catch (error) {
    if (hasCode(error, 'list_changed')) {
      return (await isGone(context, step.removedPhone)) ? 'phone_gone' : 'other_change';
    }
    if (hasCode(error, 'code_not_replaced')) return 'old_code';
    if (error instanceof SyncError && error.isUncertain) {
      return findOutcome(context, step.removedPhone);
    }
    throw error;
  }
}

type Prepared = Awaited<ReturnType<typeof prepareNewCode>> | 'new_code' | 'code_only';

async function prepare(context: SyncContext, phone?: string): Promise<Prepared> {
  try {
    return await prepareNewCode(context);
  } catch (error) {
    if (hasCode(error, 'code_replaced')) {
      return phone === undefined || (await isGone(context, phone)) ? 'new_code' : 'code_only';
    }
    throw error;
  }
}

export const useOpenCodeCheck = () =>
  useSyncStep(['openCode'], (context) => findValidCode(context));

export const useFindOutcome = () =>
  useSyncSend((context, phone: string | undefined) => findOutcome(context, phone));

export const usePrepareNewCode = () => useSyncSend<string | undefined, Prepared>(prepare);

export const useSaveNewCode = () => useSyncSend(save);

export const useCancelNewCode = () => useSyncSend<void, void>(cancelNewCode);
