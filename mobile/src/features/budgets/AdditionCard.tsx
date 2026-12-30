import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { isLargeText } from '@/components/largeText';
import { addMoney, formatMoney, type Money } from '@/domain/money';
import { t } from '@/i18n';
import { gap, useTheme } from '@/theme';

export function AdditionCard({ billed, added }: { billed: Money; added: Money }) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const isStacked = isLargeText(fontScale);
  const rows = [
    { label: t('budgets.fromBills'), amount: billed },
    { label: t('budgets.yourAddition'), amount: added },
    { label: t('budgets.limitBecomes'), amount: addMoney(billed, added) },
  ];
  return (
    <Card>
      {rows.map(({ label, amount }, index) => (
        <View
          key={label}
          accessible
          accessibilityLabel={`${label}, ${formatMoney(amount)}`}
          style={[
            styles.row,
            !isStacked && styles.sideBySide,
            index > 0 && [styles.divided, { borderTopColor: colors.line }],
          ]}
        >
          <AppText color="muted" style={!isStacked && styles.label}>
            {label}
          </AppText>
          <AmountText variant="detailValue">{formatMoney(amount)}</AmountText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: gap.inline },
  sideBySide: { flexDirection: 'row', alignItems: 'center', gap: gap.stack },
  divided: { borderTopWidth: StyleSheet.hairlineWidth },
  label: { flex: 1 },
});
