import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getJoinQuestion, mergeRecords } from '@/data/sync/join';
import { checkPassword } from '@/data/sync/listSteps';
import { checkJoinQr, makeJoinQr, openWithCode } from '@/data/sync/openRecords';
import { approvePhone, listPhones, readPhoneQr } from '@/data/sync/phones';
import { keepAndSignOut, stopSync } from '@/data/sync/signOut';
import { checkCopy, prepareStart } from '@/data/sync/start';
import { closeNotices, getSyncStatus } from '@/data/sync/status';
import type { SyncContext } from '@/data/sync/syncState';
import { phoneName } from '@/hooks/phoneName';
import { useSync } from '@/hooks/SyncProvider';
import { useSyncData } from '@/hooks/useSyncData';
import { useRead } from './useRead';
import { useSend } from './useSend';

const syncKey = ['sync'];
const statusKey = [...syncKey, 'status'];
const JOIN_CHECK = 3_000;

export const useSyncStatus = () => useRead(statusKey, getSyncStatus);

export function useSyncRead<Result>(
  name: readonly string[],
  read: (context: SyncContext) => Promise<Result>,
) {
  const context = useSyncData();
  return useQuery({ queryKey: [...syncKey, ...name], queryFn: () => read(context) });
}

export function useSyncStep<Result>(
  name: readonly string[],
  read: (context: SyncContext) => Promise<Result>,
  isNeeded = true,
) {
  const context = useSyncData();
  const client = useQueryClient();
  return useQuery({
    queryKey: [...syncKey, ...name],
    queryFn: async () => {
      const result = await read(context);
      await client.invalidateQueries({ queryKey: statusKey });
      return result;
    },
    enabled: isNeeded,
    staleTime: 'static',
    gcTime: 0,
  });
}

export function useSyncSend<Input, Result>(
  write: (context: SyncContext, input: Input) => Promise<Result>,
) {
  const context = useSyncData();
  return useSend((input: Input) => write(context, input));
}

export const useCopyCheck = (isNeeded: boolean) => useSyncStep(['copy'], checkCopy, isNeeded);

export const useFirstCode = (isNeeded: boolean) =>
  useSyncStep(['firstCode'], (context) => prepareStart(context, phoneName), isNeeded);

export const useJoinQr = () => useSyncStep(['joinQr'], (context) => makeJoinQr(context, phoneName));

export const useJoinQrCheck = (qr: string, isNeeded: boolean) => {
  const context = useSyncData();
  const client = useQueryClient();
  const { syncNow } = useSync();
  return useQuery({
    queryKey: [...syncKey, 'joinQrCheck', qr],
    queryFn: async () => {
      const result = await checkJoinQr(context);
      if (result === 'open') {
        void syncNow();
        await client.invalidateQueries({ queryKey: statusKey });
      }
      return result;
    },
    enabled: isNeeded,
    refetchInterval: JOIN_CHECK,
    gcTime: 0,
  });
};

export const useJoinQuestion = () => useSyncRead(['join'], getJoinQuestion);

export const usePhones = () => useSyncRead(['phones'], listPhones);

export const useCheckPassword = () => useSyncSend(checkPassword);

export const useOpenWithCode = () =>
  useSyncSend((context, text: string) => openWithCode(context, { text, phoneName }));

export const useReadPhoneQr = () => useSyncSend(readPhoneQr);

export const useApprovePhone = () =>
  useSyncSend(
    (
      context,
      { request, permission }: { request: Parameters<typeof approvePhone>[1]; permission: string },
    ) => approvePhone(context, request, permission),
  );

export const useMergeRecords = () => useSyncSend<void, void>(mergeRecords);

export const useKeepAndSignOut = (leave: () => void) =>
  useSyncSend<void, void>(async (context) => {
    await keepAndSignOut(context);
    leave();
  });

export const useStopSync = () => useSyncSend(stopSync);

export const useCloseNotices = () => useSyncSend(closeNotices);
