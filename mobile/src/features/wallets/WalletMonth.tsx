import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, negateMoney, type Money } from '@/domain/money';
import { formatDate, t } from '@/i18n';
import { gap, margin } from '@/theme';
import { AmountRow } from './AmountRow';

interface WalletMonthProps {
  today: LocalDate;
  moneyIn: Money;
  moneyOut: Money;
}

export function WalletMonth({ today, moneyIn, moneyOut }: WalletMonthProps) {
  const largest = Math.max(moneyIn.amount, moneyOut.amount, 1);
  return (
    <View style={styles.month}>
      <AppText variant="detailCaption" color="muted" accessibilityRole="header">
        {t('wallets.monthWithTransfers', { month: formatDate(partsOf(today), 'month') })}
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
