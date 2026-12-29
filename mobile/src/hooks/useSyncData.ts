import type { SyncContext } from '@/data/sync/syncState';
import { builtInCategoryNames } from '@/i18n';
import { useData, useIsEncrypted } from './DataProvider';

export function useSyncData(): SyncContext {
  const context = useData();
  const isEncrypted = useIsEncrypted();
  return { ...context, builtInNames: builtInCategoryNames, isEncrypted };
}
