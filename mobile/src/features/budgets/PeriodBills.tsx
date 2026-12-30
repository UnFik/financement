import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { isLargeText } from '@/components/largeText';
import { ListRow } from '@/components/ListRow';
import { periodLabel } from '@/components/periodNames';
import { SectionHeading } from '@/components/SectionHeading';
import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import type { Category } from '@/data/types';
import { amountToGive } from '@/domain/bills/billLimits';
import type { DueState } from '@/domain/bills/dueStates';
import { formatMoney, type Money } from '@/domain/money';
import type { Period } from '@/domain/period';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { billStatus, isFromBills, shortDate } from './billBudgetTexts';

interface PeriodBillsProps {
  category: Category;
  budget: PeriodBudget | undefined;
  dues: readonly DueState[];
  period: Period;
  current: Period;
  wasPaidBefore: (due: DueState) => boolean;
}

export function PeriodBills(props: PeriodBillsProps) {
  const { category, budget, dues, period, current, wasPaidBefore } = props;
  const router = useRouter();
  const today = useToday();
  if (dues.length === 0) return null;

  const icon = isCategoryIconName(category.icon) ? category.icon : 'category';
  const isCurrent = period.start === current.start;
  const unpaid =
    budget && !isFromBills(budget) && budget.rule.unpaid.amount > 0 ? budget.rule : null;
  const detailOf = (due: DueState) => {
    if (due.isPartlyPaid && due.left) {
      return t('budgets.left', { amount: formatMoney(due.left) });
    }
    return billStatus([due], today) ?? shortDate(due.date, today);
  };
  const periodNote = () => {
    const values = { period: periodLabel(period) };
    if (dues.some(({ amount }) => amount === null)) return t('budgets.noEstimate', values);
    const estimated = dues.filter(({ isEstimate }) => isEstimate);
    if (estimated.length > 0) {
      return estimated.every(wasPaidBefore)
        ? t('budgets.estimateLast')
        : t('budgets.estimateNew', values);
    }
    return period.start > current.start ? t('budgets.inPeriod', values) : null;
  };
  const notes = [
    periodNote(),
    dues.some(({ counted }) => counted.length > 0) ? t('budgets.dueDatePeriod') : null,
    unpaid ? t('budgets.unpaidNotUsed') : null,
  ].filter((note) => note !== null);

  return (
    <View style={styles.bills}>
      {unpaid && isCurrent && <Facts billed={unpaid.unpaid} free={amountToGive(unpaid)} />}
      <View>
        <SectionHeading title={t('budgets.billsHere')} />
        {dues.map((due) => (
          <ListRow
            key={`${due.billId} ${due.key}`}
            icon={icon}
            tone={categoryIconTones[icon]}
            title={due.name}
            detail={detailOf(due)}
            amount={due.amount ? formatMoney(due.amount) : undefined}
            hasArrow
            onPress={() =>
              router.navigate({
                pathname: '/bills/[id]',
                params: { id: due.billId, key: due.key },
              })
            }
          />
        ))}
      </View>
      {notes.map((note) => (
        <AppText key={note} variant="detailMuted" color="muted" style={styles.note}>
          {note}
        </AppText>
      ))}
    </View>
  );
}

function Facts({ billed, free }: { billed: Money; free: Money }) {
  const { fontScale } = useWindowDimensions();
  const facts = [
    { title: t('budgets.stillBilled'), amount: formatMoney(billed) },
    { title: t('budgets.canGive'), amount: formatMoney(free) },
  ];
  return (
    <Card>
      <View style={!isLargeText(fontScale) && styles.facts}>
        {facts.map(({ title, amount }) => (
          <View
            key={title}
            accessible
            accessibilityLabel={`${title}, ${amount}`}
            style={!isLargeText(fontScale) && styles.fact}
          >
            <AppText variant="detailMuted" color="muted">
              {title}
            </AppText>
            <AppText variant="detailStrong">{amount}</AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  bills: { gap: gap.stack },
  note: { paddingHorizontal: margin.row },
  facts: { flexDirection: 'row', gap: gap.stack },
  fact: { flex: 1 },
});
