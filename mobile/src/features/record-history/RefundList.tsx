import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { phoneLabel } from '@/components/phoneLabel';
import type { ExpenseRefunds } from '@/data/records/refunds';
import { partsOf } from '@/domain/localDate';
import { formatMoney, sumMoney, type Money } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useToday } from '@/hooks/useToday';
import { formatDay, t } from '@/i18n';
import { gap } from '@/theme';

interface RefundListProps {
  data: ExpenseRefunds;
  total: Money;
  isSplit: boolean;
}

export function RefundList({ data, total, isSplit }: RefundListProps) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const today = useToday();
  const left = sumMoney(
    data.left.map(({ amount }) => amount),
    total.currency,
  );
  const hasOtherPhone = data.refunds.some(({ isThisPhone }) => !isThisPhone);
  return (
    <View>
      <View style={styles.heading}>
        <AppText variant="bodyLabel" accessibilityRole="header" style={styles.title}>
          {t('recordHistory.refundList')}
        </AppText>
        <AppText variant="detailMuted" color="muted">
          {formatMoney(total)}
        </AppText>
      </View>
      {data.refunds.map((refund) => {
        const day = formatDay(partsOf(refund.date), partsOf(today), 'dayMonth');
        const date = hasOtherPhone ? `${phoneLabel(data.refunds, refund)}, ${day}` : day;
        return (
          <ListRow
            key={refund.id}
            icon="back"
            tone="mint"
            title={t('recordHistory.refundRow')}
            detail={isSplit ? `${nameOfCategory(refund.category)} · ${date}` : date}
            mark={refund.isCounted ? undefined : t('syncBudgets.notCounted')}
            amount={formatMoney(refund.amount, 'always')}
            onPress={() =>
              router.navigate({
                pathname: '/records/[id]/refunds/[refundId]',
                params: { id, refundId: refund.id },
              })
            }
          />
        );
      })}
      {data.canRefund ? (
        <AppText variant="detailCaption" color="muted">
          {t('recordHistory.refundLeftAmount', { amount: formatMoney(left) })}
        </AppText>
      ) : (
        <Notice icon="info" text={t('recordHistory.refundAllBack')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', flexWrap: 'wrap', columnGap: gap.stack },
  title: { flexGrow: 1 },
});
