import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import type { Wallet } from '@/data/types';
import { t } from '@/i18n';
import { colors as schemes, gap, margin, radius, useTheme } from '@/theme';
import { walletColors } from './walletColors';
import { balanceTexts } from './walletTexts';

interface WalletBalanceCardProps {
  wallet: Wallet;
  share?: string;
  onPress: () => void;
}

export function WalletBalanceCard({ wallet, share, onPress }: WalletBalanceCardProps) {
  const { colors } = useTheme();
  const { title, amount } = balanceTexts(wallet);
  const action = t('wallets.openCalculation');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, amount, share, action].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors[walletColors[wallet.type]] },
        pressed && styles.pressed,
      ]}
    >
      <AppText variant="detailMuted" style={styles.onColor}>
        {title}
      </AppText>
      <AppText variant="amountTotal" numberOfLines={1} adjustsFontSizeToFit style={styles.onColor}>
        {amount}
      </AppText>
      {share && (
        <AppText variant="detailCaption" style={styles.onColor}>
          {share}
        </AppText>
      )}
      <View style={styles.action}>
        <AppText variant="detailStrong" style={styles.onColor}>
          {action}
        </AppText>
        <Icon name="forward" scheme="light" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: gap.inline,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: margin.card,
  },
  action: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  onColor: { color: schemes.light.ink },
  pressed: { opacity: 0.8 },
});
