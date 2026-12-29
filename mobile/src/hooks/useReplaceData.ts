import { replaceData } from '@/data/openData';
import type { ReplaceData } from '@/data/server/accountRepository';
import { useSync } from './SyncProvider';

export function useReplaceData(): ReplaceData {
  const { replaceData: showNewData } = useSync();
  return async (fill) => {
    const opened = await replaceData(fill);
    await showNewData(opened);
    return opened;
  };
}
