import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import type { Account } from '@/data/server/accountRepository';
import type { SyncStatus } from '@/data/sync/status';
import { useAccount, useRecordCount } from '@/hooks/queries/useAccount';
import { useSyncStatus } from '@/hooks/queries/useSyncState';
import { PhoneRemoved } from './StatePages';

export interface SyncView {
  readonly account: Account;
  readonly status: SyncStatus;
  readonly count: number;
}

export function SyncGate({ children }: { children: (view: SyncView) => ReactNode }) {
  const { data: account, error: accountError } = useAccount();
  const { data: status, error: statusError } = useSyncStatus();
  const { data: count, error: countError } = useRecordCount();
  const error = accountError ?? statusError ?? countError;
  if (error) throw error;
  if (account === undefined || status === undefined || count === undefined) return null;
  if (account === null) return <Redirect href="/account/sign-in" />;
  if (account.endReason === 'phone_removed') return <PhoneRemoved count={count} />;
  if (account.endReason || !account.isEmailProved) return <Redirect href="/account" />;
  return children({ account, status, count });
}
