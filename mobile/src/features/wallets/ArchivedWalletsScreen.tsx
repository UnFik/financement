import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ListRow } from '@/components/ListRow';
import { SaveFailed } from '@/components/SaveFailed';
import { balanceText } from '@/components/balanceText';
import { typeUnlessInName } from '@/components/walletDetail';
import { walletIcons } from '@/components/WalletPicker';
import { useActivateWallet, useArchivedWallets } from '@/hooks/queries/useWallets';
import { useWaiting } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { walletContent, WalletFrame } from './WalletPage';

export function ArchivedWalletsScreen() {
  const router = useRouter();
  const waiting = useWaiting('wallet');
  const { data: wallets, error } = useArchivedWallets();
  const activation = useActivateWallet();
  if (error) throw error;
  if (!wallets) return null;
  const goToList = () => router.dismissTo('/wallets');
  const activate = (id: string) => activation.mutate(id, { onSuccess: goToList });

  return (
    <WalletFrame title={t('wallets.archived')}>
      <FlatList
        data={wallets}
        keyExtractor={({ id }) => id}
        contentContainerStyle={[walletContent.content, styles.list]}
        ListHeaderComponent={
          wallets.length > 0 ? (
            <AppText color="muted" style={styles.text}>
              {t('wallets.archivedText')}
            </AppText>
          ) : undefined
        }
        renderItem={({ item }) => (
          <View>
            <ListRow
              title={item.name}
              detail={typeUnlessInName(item)}
              detailAmount={balanceText(item.type, item.balance)}
              icon={walletIcons[item.type]}
              mark={waiting.has(item.id) ? t('syncQuestions.mark') : undefined}
              onPress={waiting.has(item.id) ? () => waiting.open(item.id) : undefined}
            />
            <View style={styles.action}>
              <Button
                label={t('wallets.activate', { name: item.name })}
                variant="second"
                isBusy={activation.isPending && activation.variables === item.id}
                isDisabled={activation.isPending}
                onPress={() => activate(item.id)}
              />
            </View>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            picture="wallets"
            title={t('wallets.archivedEmpty')}
            text={t('wallets.archivedEmptyText')}
            action={{ label: t('wallets.backToList'), onPress: goToList }}
          />
        }
      />
      <SaveFailed
        error={activation.error}
        onRetry={() => {
          if (activation.variables) activate(activation.variables);
        }}
        onClose={activation.reset}
      />
    </WalletFrame>
  );
}

const styles = StyleSheet.create({
  list: { gap: gap.stack },
  text: { paddingHorizontal: margin.row },
  action: { paddingHorizontal: margin.button },
});
