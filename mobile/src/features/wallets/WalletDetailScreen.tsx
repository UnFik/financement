import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { RecordDays } from '@/components/RecordDays';
import type { Wallet } from '@/data/types';
import { periodOf } from '@/domain/period';
import { walletShares } from '@/domain/wallets/walletShares';
import { useRecords, useWalletTotals } from '@/hooks/queries/useRecords';
import { useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { useWaiting } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { gap, inset } from '@/theme';
import { WalletActions } from './WalletActions';
import { WalletBalanceCard } from './WalletBalanceCard';
import { WalletById } from './WalletById';
import { WalletMonth } from './WalletMonth';
import { WalletFrame } from './WalletPage';
import { categoryDetail, fixedNames } from './walletRecords';
import { shareText } from './walletTexts';

const START_DAY = 1;

export function WalletDetailScreen() {
  return (
    <WalletById title={t('wallets.title')}>
      {(wallet) => <WalletDetail key={wallet.id} wallet={wallet} />}
    </WalletById>
  );
}

function WalletDetail({ wallet }: { wallet: Wallet }) {
  const { id, name, balance, isArchived } = wallet;
  const router = useRouter();
  const waiting = useWaiting('record');
  const today = useToday();
  const wallets = useWallets();
  const totals = useWalletTotals(id, periodOf(today, START_DAY));
  const records = useRecords({ walletId: id }, fixedNames());
  for (const { error } of [wallets, totals, records]) {
    if (error) throw error;
  }
  if (!wallets.data || !totals.data || !records.data) return null;
  const share = walletShares(wallets.data).get(id);
  const params = { id };

  return (
    <WalletFrame title={name}>
      <RecordDays
        days={records.data.days}
        today={today}
        waiting={waiting}
        detailOf={categoryDetail}
        onOpen={(recordId) =>
          router.navigate({ pathname: '/records/[id]', params: { id: recordId } })
        }
        header={
          <View style={styles.header}>
            <WalletBalanceCard
              wallet={wallet}
              share={
                share === undefined
                  ? undefined
                  : t('wallets.shareOf', { share: shareText(share, balance) })
              }
              onPress={() => router.navigate({ pathname: '/wallets/[id]/balance', params })}
            />
            {!isArchived && (
              <WalletActions
                onAdjust={() => router.navigate({ pathname: '/wallets/[id]/adjust', params })}
                onChange={() => router.navigate({ pathname: '/wallets/[id]/edit', params })}
              />
            )}
            <WalletMonth today={today} {...totals.data} />
          </View>
        }
        empty={
          <EmptyState
            title={t('wallets.noRecords')}
            text={t('wallets.noRecordsText')}
            action={
              isArchived
                ? {
                    label: t('wallets.archivedOpen'),
                    onPress: () => router.navigate('/wallets/archived'),
                  }
                : {
                    label: t('recordHistory.addRecord'),
                    onPress: () =>
                      router.navigate({ pathname: '/records/new', params: { walletId: id } }),
                  }
            }
          />
        }
      />
    </WalletFrame>
  );
}

const styles = StyleSheet.create({
  header: { gap: inset.row, paddingVertical: gap.inline },
});
