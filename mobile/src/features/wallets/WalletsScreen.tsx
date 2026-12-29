import { useRouter } from 'expo-router';
import { EmptyState } from '@/components/EmptyState';
import { ListRow } from '@/components/ListRow';
import { SectionHeading } from '@/components/SectionHeading';
import { useArchivedWallets, useWallets } from '@/hooks/queries/useWallets';
import { useWaiting } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { PersonalBalance } from './PersonalBalance';
import { WalletCards } from './WalletCards';
import { WalletPage } from './WalletPage';

export function WalletsScreen() {
  const router = useRouter();
  const waiting = useWaiting('wallet');
  const active = useWallets();
  const archived = useArchivedWallets();
  for (const { error } of [active, archived]) {
    if (error) throw error;
  }
  if (!active.data || !archived.data) return null;
  const wallets = active.data;
  const add = () => router.navigate('/wallets/new');

  return (
    <WalletPage title={t('wallets.title')}>
      {wallets.length === 0 ? (
        <EmptyState
          picture="wallets"
          title={t('wallets.emptyTitle')}
          text={t('wallets.emptyText')}
          action={{ label: t('wallets.add'), onPress: add }}
        />
      ) : (
        <>
          <PersonalBalance wallets={wallets} />
          <ListRow
            title={t('wallets.wealth')}
            detail={t('wallets.wealthText')}
            icon="salary"
            tone="mint"
            hasArrow
            onPress={() => router.navigate('/later/wealth')}
          />
          <SectionHeading
            title={t('wallets.listTitle')}
            detail={t('wallets.listCount', { count: wallets.length })}
          />
          <WalletCards
            wallets={wallets}
            waiting={waiting}
            onOpen={(id) => router.navigate({ pathname: '/wallets/[id]', params: { id } })}
            onAdd={add}
          />
          <ListRow
            title={t('wallets.sharedWallets')}
            detail={t('wallets.sharedWalletsText')}
            icon="profile"
            hasArrow
            onPress={() => router.navigate('/later/sharedWallets')}
          />
        </>
      )}
      {archived.data.length > 0 && (
        <ListRow
          title={t('wallets.archived')}
          detail={t('wallets.archivedCount', { count: archived.data.length })}
          icon="archive"
          hasArrow
          onPress={() => router.navigate('/wallets/archived')}
        />
      )}
    </WalletPage>
  );
}
