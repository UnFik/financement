import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import type { Wallet } from '@/data/types';
import { formatMoney } from '@/domain/money';
import { personalBalance } from '@/domain/wallets/personalBalance';
import { walletShares } from '@/domain/wallets/walletShares';
import { isCreditCard } from '@/domain/wallets/walletType';
import { t } from '@/i18n';
import { gap, inset, useTheme } from '@/theme';
import { walletColors } from './walletColors';
import { shareText } from './walletTexts';

const BAR_GAP = 3;
const BAR_HEIGHT = 14;
const SMALLEST_PART = 4;

export function PersonalBalance({ wallets }: { wallets: readonly Wallet[] }) {
  const { colors } = useTheme();
  const title = t('wallets.personalBalance');
  const amount = formatMoney(personalBalance(wallets));
  const shares = walletShares(wallets);
  const parts = wallets.flatMap((wallet) => {
    const share = shares.get(wallet.id);
    return share === undefined ? [] : [{ ...wallet, share }];
  });
  return (
    <Card title={title}>
      <AppText
        variant="amountTotal"
        accessibilityLabel={`${title}, ${amount}`}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {amount}
      </AppText>
      {parts.length > 0 && (
        <>
          <View aria-hidden style={styles.bar}>
            {parts
              .filter(({ balance }) => balance.amount > 0)
              .map(({ id, type, share }) => (
                <View
                  key={id}
                  style={[
                    styles.part,
                    { flexGrow: share, backgroundColor: colors[walletColors[type]] },
                  ]}
                />
              ))}
          </View>
          <View style={styles.texts}>
            {parts.map(({ id, type, name, balance, share }) => {
              const text = shareText(share, balance);
              return (
                <View key={id} accessible accessibilityLabel={`${name}, ${text}`}>
                  <View style={styles.name}>
                    <View style={[styles.dot, { backgroundColor: colors[walletColors[type]] }]} />
                    <AppText variant="detailCaption" color="muted" style={styles.shrink}>
                      {name}
                    </AppText>
                  </View>
                  <AppText variant="detailStrong">{text}</AppText>
                </View>
              );
            })}
          </View>
        </>
      )}
      {wallets.some(({ type }) => isCreditCard(type)) && (
        <AppText variant="detailCaption" color="muted">
          {t('wallets.creditCardText')}
        </AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: BAR_HEIGHT,
    flexDirection: 'row',
    gap: BAR_GAP,
    borderRadius: BAR_HEIGHT / 2,
    overflow: 'hidden',
  },
  part: { flexBasis: 0, minWidth: SMALLEST_PART },
  texts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: inset.row, rowGap: gap.inline },
  name: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  dot: { width: 10, height: 10, borderRadius: 3 },
  shrink: { flexShrink: 1 },
});
