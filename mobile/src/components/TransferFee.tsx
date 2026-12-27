import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatMoney } from '@/domain/money';
import { t } from '@/i18n';
import { gap, radius, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { FeeSheet, totalWithFee, type TransferFeeProps } from './FeeSheet';
import { Icon } from './Icon';

export function TransferFee(props: TransferFeeProps) {
  const { fee, amount } = props;
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const saved = fee && fee.amount > 0 ? fee : null;
  const title = t('recordEntry.feeTitle');
  const shownFee = saved ? formatMoney(saved) : t('recordEntry.feeNone');
  const total = saved && totalWithFee(amount, saved);
  const totalText = total && t('recordEntry.feeTotal', { total });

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
      <FeeSheet {...props} fee={saved} isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: gap.stack,
    borderRadius: radius.card,
    paddingHorizontal: gap.inline,
    paddingVertical: gap.inline,
  },
  texts: { flexGrow: 1, flexShrink: 1 },
  value: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  valueText: { flexShrink: 1 },
});
