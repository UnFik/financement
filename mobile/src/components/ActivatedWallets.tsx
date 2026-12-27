import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useWallets } from '@/hooks/queries/useWallets';
import { t } from '@/i18n';
import { gap } from '@/theme';
import { balanceText } from './balanceText';
import { Notice } from './Notice';

const SEPARATOR = ',';

export const activatedParams = (wallets: readonly { readonly id: string }[]) => ({
  activated: wallets.map(({ id }) => id).join(SEPARATOR) || undefined,
});

export function ActivatedWallets() {
  const router = useRouter();
  const { activated } = useLocalSearchParams<{ activated?: string }>();
  const { data: wallets } = useWallets();
  const ids = activated?.split(SEPARATOR) ?? [];
  const shown = wallets?.filter(({ id }) => ids.includes(id)) ?? [];
  if (shown.length === 0) return null;
  return (
    <View style={styles.notices}>
      {shown.map(({ id, name, type, balance }) => (
        <Notice
          key={id}
          kind="success"
          title={t('recordHistory.walletActive', { name })}
          text={t('recordHistory.walletActiveText', { balance: balanceText(type, balance) })}
          action={{
            label: t('common.close'),
            onPress: () =>
              router.setParams(activatedParams(shown.filter((wallet) => wallet.id !== id))),
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  notices: { gap: gap.stack },
});
