import type { ReactNode } from 'react';
import { useGoTo } from '@/hooks/useGoTo';
import { SyncGate, type SyncView } from './SyncGate';

function ToSync() {
  useGoTo('/account/sync');
  return null;
}

export function ActiveGate({ children }: { children: (view: SyncView) => ReactNode }) {
  return (
    <SyncGate>{(view) => (view.status.state === 'active' ? children(view) : <ToSync />)}</SyncGate>
  );
}
