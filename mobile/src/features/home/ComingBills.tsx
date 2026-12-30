import { StyleSheet, View } from 'react-native';
import { SectionHeading } from '@/components/SectionHeading';
import { daysBetween, partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, type Money } from '@/domain/money';
import { formatDay, t } from '@/i18n';
import { gap } from '@/theme';
import { BillDueRow } from './BillDueRow';
import type { HomeDue } from './homeBills';

interface ComingBillsProps {
  items: readonly HomeDue[];
  total: Money;
  today: LocalDate;
}

export function ComingBills({ items, total, today }: ComingBillsProps) {
  if (items.length === 0) return null;
  const line = ({ due }: HomeDue) => {
    const days = daysBetween(today, due.date);
    const left = days === 0 ? t('bills.dueToday') : t('bills.left', { days });
    return `${formatDay(partsOf(due.date), partsOf(today), 'dayMonth')} · ${left}`;
  };
  return (
    <View style={styles.group}>
      <SectionHeading title={t('home.coming')} detail={formatMoney(total)} />
      {items.map((item) => (
        <BillDueRow key={`${item.billId} ${item.due.key}`} item={item} detail={line(item)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ group: { paddingTop: gap.stack } });
