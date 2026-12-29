import type { ReactNode } from 'react';
import { useGoTo } from '@/hooks/useGoTo';
import { SyncGate } from './SyncGate';

interface OpenGateProps {
  children: ReactNode;
}

const openStates = ['join_question', 'active'];
const lockedStates = ['locked', 'not_started', 'copy_replaced', 'stopped'];

export function OpenGate({ children }: OpenGateProps) {
  return (
    <SyncGate>{({ status: { state } }) => <Locked state={state}>{children}</Locked>}</SyncGate>
  );
}

function Locked({ state, children }: { state: string; children: ReactNode }) {
  const isOpen = openStates.includes(state);
  const isElsewhere = !isOpen && !lockedStates.includes(state);
  useGoTo(isOpen ? '/account/sync/opened' : isElsewhere ? '/account/sync' : null);
  return isOpen || isElsewhere ? null : children;
}
