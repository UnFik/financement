import { useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import type { OpenedData } from '@/data/openData';
import { phoneSignals } from '@/data/sync/phoneSignals';
import { syncNow, type SyncOutcome } from '@/data/sync/syncNow';
import { startSyncSchedule, type SyncActivity, type SyncSchedule } from '@/data/sync/syncSchedule';
import { takeSyncWarnings } from '@/data/sync/syncWarnings';
import { addSyncWarned } from './syncWarned';
import { useSyncData } from './useSyncData';

interface SyncControl {
  readonly activity: SyncActivity;
  readonly syncNow: () => Promise<SyncOutcome>;
  readonly replaceData: (opened: OpenedData) => Promise<void>;
}

const Context = createContext<SyncControl>({
  activity: { isRunning: false, trouble: null, reason: null },
  syncNow: () => Promise.resolve({ code: 'not_ready' }),
  replaceData: () => Promise.resolve(),
});

interface SyncProviderProps extends PropsWithChildren {
  replaceData: (opened: OpenedData) => Promise<void>;
}

export function SyncProvider({ replaceData, children }: SyncProviderProps) {
  const { activity: noActivity } = use(Context);
  const context = useSyncData();
  const client = useQueryClient();
  const schedule = useRef<SyncSchedule>(null);
  const [activity, setActivity] = useState(noActivity);

  useEffect(() => {
    const started = startSyncSchedule({
      sync: () => syncNow(context),
      signals: phoneSignals,
      onChange: setActivity,
      onSynced: () => {
        const warned = takeSyncWarnings(context).map(({ category }) => category.id);
        if (warned.length > 0) addSyncWarned(client, warned);
        void client.invalidateQueries();
      },
    });
    const removeWatch = client.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'success') started.noteWrite();
    });
    schedule.current = started;
    return () => {
      removeWatch();
      started.stop();
    };
  }, [context, client]);

  const control: SyncControl = {
    activity,
    syncNow: () => schedule.current?.syncNow() ?? syncNow(context),
    replaceData,
  };
  return <Context value={control}>{children}</Context>;
}

export const useSync = () => use(Context);
