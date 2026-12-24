import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { addMoney, formatMoney, zeroMoney, type Money } from '@/domain/money';
import { t } from '@/i18n';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';
import { AmountSheet } from './AmountSheet';
import { AppText } from './AppText';
import { Icon } from './Icon';

export interface TransferFeeProps {
  fee: Money | null;
  amount: Money;
  walletName: string;
  categoryName: string;
  onChange: (fee: Money | null) => void;
}

export function TransferFee({ fee, amount, walletName, categoryName, onChange }: TransferFeeProps) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const saved = fee && hasMoney(fee) ? fee : null;
  const title = t('recordEntry.feeTitle');
  const shownFee = saved ? formatMoney(saved) : t('recordEntry.feeNone');
  const total = saved && totalOf(amount, saved);
  const totalText = total && t('recordEntry.feeTotal', { total });

  const save = (next: Money | null) => {
    setIsOpen(false);
    onChange(next && hasMoney(next) ? next : null);
  };
  const textsFor = (draft: Money) => {
    const draftTotal = totalOf(amount, draft);
    return [
      t('recordEntry.feeCategory', { category: categoryName }),
      ...(draftTotal
        ? [t('recordEntry.feeTotalFrom', { total: draftTotal, wallet: walletName })]
        : []),
    ];
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, shownFee, totalText].filter(Boolean).join(', ')}
        onPress={() => setIsOpen(true)}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.tint }]}
      >
        <View style={styles.texts}>
          <AppText variant="detailStrong">{title}</AppText>
          {totalText && (
            <AppText variant="detailMuted" color="muted">
              {totalText}
            </AppText>
          )}
        </View>
        <View style={styles.value}>
          <AppText variant="detailValue" color={saved ? 'ink' : 'muted'} style={styles.valueText}>
            {shownFee}
          </AppText>
          <Icon name="down" size={20} color="muted" />
        </View>
      </Pressable>
      <AmountSheet
        isOpen={isOpen}
        title={title}
        value={saved ?? zeroMoney}
        textsFor={textsFor}
        remove={
          saved ? { label: t('recordEntry.feeDelete'), onPress: () => save(null) } : undefined
        }
        onSave={save}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}

const hasMoney = (value: Money) => value.amount > 0;

function totalOf(amount: Money, fee: Money) {
  return hasMoney(amount) && hasMoney(fee) ? formatMoney(addMoney(amount, fee)) : null;
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: gap.stack,
    borderRadius: radius.card,
    paddingHorizontal: margin.row,
    paddingVertical: gap.inline,
  },
  texts: { flexGrow: 1, flexShrink: 1 },
  value: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  valueText: { flexShrink: 1 },
});
