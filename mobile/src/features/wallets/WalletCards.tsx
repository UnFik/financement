import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { balanceText } from '@/components/balanceText';
import { Icon } from '@/components/Icon';
import { Mark } from '@/components/Mark';
import { typeUnlessInName } from '@/components/walletDetail';
import type { Wallet } from '@/data/types';
import type { Waiting } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { colors as schemes, gap, inset, margin, radius, useTheme } from '@/theme';
import { walletColors } from './walletColors';
import { isLargeText } from '@/components/largeText';

interface WalletCardsProps {
  wallets: readonly Wallet[];
  waiting: Waiting;
  onOpen: (id: string) => void;
  onAdd: () => void;
}

const CARD_HEIGHT = 132;
export function WalletCards({ wallets, waiting, onOpen, onAdd }: WalletCardsProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.cards}>
      {wallets.map(({ id, name, type, balance }) => {
        const typeText = typeUnlessInName({ name, type });
        const isWaiting = waiting.has(id);
        const mark = isWaiting ? t('syncQuestions.mark') : undefined;
        const shownBalance = balanceText(type, balance);
        return (
          <Cell key={id}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={[mark ?? typeText, name, shownBalance].filter(Boolean).join(', ')}
              onPress={() => (isWaiting ? waiting.open : onOpen)(id)}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: colors[walletColors[type]] },
                pressed && styles.pressed,
              ]}
            >
              {mark && <Mark text={mark} scheme="light" />}
              {typeText && !mark && (
                <AppText variant="detailCaption" style={styles.onColor}>
                  {typeText}
                </AppText>
              )}
              <View style={styles.name}>
                <AppText variant="detailStrong" style={styles.onColor}>
                  {name}
                </AppText>
                <AmountText variant="bodyLead" style={styles.onColor}>
                  {shownBalance}
                </AmountText>
              </View>
            </Pressable>
          </Cell>
        );
      })}
      <Cell>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('wallets.add')}
          onPress={onAdd}
          style={({ pressed }) => [
            styles.card,
            styles.add,
            { borderColor: colors.border },
            pressed && { backgroundColor: colors.tint },
          ]}
        >
          <Icon name="add" />
          <AppText variant="detailStrong">{t('wallets.add')}</AppText>
        </Pressable>
      </Cell>
    </View>
  );
}

function Cell({ children }: { children: ReactNode }) {
  const { fontScale } = useWindowDimensions();
  return <View style={isLargeText(fontScale) ? styles.full : styles.half}>{children}</View>;
}

const styles = StyleSheet.create({
  cards: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: gap.stack,
    paddingHorizontal: margin.card - gap.stack / 2,
  },
  half: { width: '50%', paddingHorizontal: gap.stack / 2 },
  full: { width: '100%', paddingHorizontal: gap.stack / 2 },
  card: {
    flexGrow: 1,
    minHeight: CARD_HEIGHT,
    gap: gap.stack,
    borderRadius: radius.card,
    padding: inset.row,
  },
  name: { marginTop: 'auto' },
  add: { borderWidth: 1.5, borderStyle: 'dashed' },
  onColor: { color: schemes.light.ink },
  pressed: { opacity: 0.8 },
});
