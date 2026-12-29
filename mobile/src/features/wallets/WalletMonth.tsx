import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { isCalendarMonth, periodLabel } from '@/components/periodNames';
import { partsOf } from '@/domain/localDate';
import { formatMoney, negateMoney, type Money } from '@/domain/money';
import type { Period } from '@/domain/period';
import { formatDate, t } from '@/i18n';
import { gap, margin } from '@/theme';
import { AmountRow } from './AmountRow';

interface WalletMonthProps {
  period: Period;
  moneyIn: Money;
  moneyOut: Money;
}

export function WalletMonth({ period, moneyIn, moneyOut }: WalletMonthProps) {
  const largest = Math.max(moneyIn.amount, moneyOut.amount, 1);
  const month = isCalendarMonth(period)
    ? formatDate(partsOf(period.start), 'month')
    : periodLabel(period);
  return (
    <View style={styles.month}>
      <AppText variant="detailCaption" color="muted" accessibilityRole="header">
        {t('wallets.monthWithTransfers', { month })}
      </AppText>
      <AmountRow
        label={t('home.moneyIn')}
        amount={formatMoney(moneyIn, 'always')}
        bar={{ part: moneyIn.amount / largest, color: 'positive' }}
      />
      <AmountRow
        label={t('home.moneyOut')}
        amount={formatMoney(negateMoney(moneyOut), 'always')}
        bar={{ part: moneyOut.amount / largest, color: 'alert' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  month: { gap: gap.stack, paddingHorizontal: margin.row },
});
