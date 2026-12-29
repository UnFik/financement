import { replaceData } from '@/data/openData';
import { deleteAndSignOut } from '@/data/sync/signOut';
import { useSync } from '@/hooks/SyncProvider';
import { useSyncSend } from './useSyncState';

export const useDeleteAndSignOut = () => {
  const { replaceData: showNewData } = useSync();
  return useSyncSend<() => void, void>(async (context, leave) => {
    await showNewData(await deleteAndSignOut(context, replaceData));
    leave();
  });
};
