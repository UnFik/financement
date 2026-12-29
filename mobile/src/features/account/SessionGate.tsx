import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import type { Account } from '@/data/server/accountRepository';
import { useAccount } from '@/hooks/queries/useAccount';
import { DeletedAccount } from './DeletedAccount';
import { EndedSession } from './EndedSession';

interface SessionGateProps {
  children: (account: Account) => ReactNode;
}

export function SessionGate({ children }: SessionGateProps) {
  const { data: account, error } = useAccount();
  if (error) throw error;
  if (account === undefined) return null;
  if (account === null) return <Redirect href="/account/sign-in" />;
  if (account.endReason === 'account_deleted') return <DeletedAccount account={account} />;
  if (account.endReason === 'phone_removed') return <Redirect href="/account/sync" />;
  if (account.endReason) return <EndedSession reason={account.endReason} />;
  return children(account);
}
