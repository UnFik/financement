import { useLocalSearchParams, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { EmptyState } from '@/components/EmptyState';
import type { Wallet } from '@/data/types';
import { useWallet } from '@/hooks/queries/useWallets';
import { t } from '@/i18n';
import { WalletPage } from './WalletPage';

interface WalletByIdProps {
  title: string;
  children: (wallet: Wallet) => ReactNode;
}

export function WalletById({ title, children }: WalletByIdProps) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: wallet, error } = useWallet(id);
  if (error) throw error;
  if (wallet === undefined) return null;
  if (wallet) return children(wallet);
  return (
    <WalletPage title={title}>
      <EmptyState
        picture="search"
        title={t('wallets.notFound')}
        text={t('wallets.notFoundText')}
        action={{ label: t('wallets.backToList'), onPress: () => router.dismissTo('/wallets') }}
      />
    </WalletPage>
  );
}
