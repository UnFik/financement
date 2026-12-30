import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { isLargeText } from '@/components/largeText';
import type { BudgetUse } from '@/domain/budgets/budgetUse';
import { formatMoney } from '@/domain/money';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { BudgetBar } from '@/components/BudgetBar';
import { isOver } from './budgetTexts';

export function BudgetSummary({ total }: { total: BudgetUse }) {
  const { fontScale } = useWindowDimensions();
  const isExcess = isOver(total);
  const title = t(isExcess ? 'budgets.totalExcess' : 'budgets.totalLeft');
  const amount = formatMoney(isExcess ? total.excess : total.left);
  const used =
    total.percentage === null ? null : t('budgets.used', { percentage: total.percentage });
  const sum = formatMoney(total.limit);
  const limit = isLargeText(fontScale) ? t('budgets.limitOf', { amount: sum }) : sum;
  return (
    <View
      accessible
      accessibilityLabel={[title, amount, used, limit].filter(Boolean).join(', ')}
      style={styles.summary}
    >
      <AppText color={isExcess ? 'alert' : 'muted'}>{title}</AppText>
      <AppText
        variant="amountTotal"
        color={isExcess ? 'alert' : 'ink'}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {amount}
      </AppText>
      <BudgetBar use={total} />
      <View style={styles.row}>
        {used && <AppText variant="detailMuted">{used}</AppText>}
        <AppText variant="detailMuted" style={styles.limit}>
          {limit}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: gap.inline, paddingHorizontal: margin.row },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: gap.stack },
  limit: { flexGrow: 1, textAlign: 'right' },
});
