import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatMoney, zeroMoney, type Money } from '@/domain/money';
import { inset, margin, radius, useTheme } from '@/theme';
import { AmountSheet } from './AmountSheet';
import { AppText } from './AppText';

interface WalletAmountProps {
  label: string;
  value: Money;
  text?: string;
  onChange: (value: Money) => void;
}

const CARD_HEIGHT = 140;

export function WalletAmount({ label, value, text, onChange }: WalletAmountProps) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const amount = formatMoney(value);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${amount}`}
        onPress={() => setIsOpen(true)}
        style={({ pressed }) => [
          styles.card,
          { backgroundColor: colors[pressed ? 'pressed' : 'primary'] },
        ]}
      >
        <View style={styles.heading}>
          <AppText variant="detailMuted" color="onPrimary" style={styles.label}>
            {label}
          </AppText>
          <View style={[styles.mark, { backgroundColor: colors.mint }]} />
        </View>
        <AppText variant="amountTotal" color="onPrimary" numberOfLines={1} adjustsFontSizeToFit>
          {amount}
        </AppText>
      </Pressable>
      <AmountSheet
        isOpen={isOpen}
        title={label}
        value={value.amount < 0 ? zeroMoney : value}
        textsFor={() => (text ? [text] : [])}
        onSave={(next) => {
          setIsOpen(false);
          onChange(next);
        }}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: CARD_HEIGHT,
    gap: inset.row,
    borderRadius: radius.sheet,
    marginHorizontal: margin.button,
    paddingHorizontal: inset.page,
    paddingVertical: inset.page,
  },
  heading: { flexDirection: 'row', alignItems: 'flex-start', gap: inset.row },
  label: { flex: 1 },
  mark: { width: 32, height: 5, borderRadius: 3 },
});
