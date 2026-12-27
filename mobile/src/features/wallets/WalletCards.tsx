import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { balanceText } from '@/components/balanceText';
import { Icon } from '@/components/Icon';
import { walletTypeText } from '@/components/walletTypeText';
import type { Wallet } from '@/data/types';
import { t } from '@/i18n';
import { colors as schemes, gap, inset, margin, radius, useTheme } from '@/theme';
import { walletColors } from './walletColors';

interface WalletCardsProps {
  wallets: readonly Wallet[];
  onOpen: (id: string) => void;
  onAdd: () => void;
}

const CARD_HEIGHT = 132;
const LARGE_TEXT = 1.3;

export function WalletCards({ wallets, onOpen, onAdd }: WalletCardsProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.cards}>
      {wallets.map(({ id, name, type, balance }) => {
        const texts = [walletTypeText(type), name, balanceText(type, balance)] as const;
        return (
          <Cell key={id}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={texts.join(', ')}
              onPress={() => onOpen(id)}
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: colors[walletColors[type]] },
                pressed && styles.pressed,
              ]}
            >
              <AppText variant="detailCaption" style={styles.onColor}>
                {texts[0]}
              </AppText>
              <View>
                <AppText variant="detailStrong" style={styles.onColor}>
                  {texts[1]}
                </AppText>
                <AppText variant="bodyLead" style={styles.onColor}>
                  {texts[2]}
                </AppText>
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
  return <View style={fontScale >= LARGE_TEXT ? styles.full : styles.half}>{children}</View>;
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
    justifyContent: 'space-between',
    gap: gap.stack,
    borderRadius: radius.card,
    padding: inset.row,
  },
  add: { borderWidth: 1.5, borderStyle: 'dashed' },
  onColor: { color: schemes.light.ink },
  pressed: { opacity: 0.8 },
});
