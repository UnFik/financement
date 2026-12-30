import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { categoryChoice } from '@/components/CategoryPanel';
import { isCalendarMonth, periodLabel } from '@/components/periodNames';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { walletIcons } from '@/components/WalletPicker';
import type { Category } from '@/data/types';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { periodAt, type StartDayHistory } from '@/domain/period';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useCategories } from '@/hooks/queries/useCategories';
import { useWallets } from '@/hooks/queries/useWallets';
import { formatDate, t } from '@/i18n';
import { dateNames } from '@/i18n/id';
import { gap, margin } from '@/theme';
import { balanceText } from '@/components/balanceText';
import { FilterChip } from './FilterChip';
import { MonthSheet } from './MonthSheet';
import type { Filters, MonthFilter } from './recordFilter';

interface RecordFiltersProps {
  filters: Filters;
  today: LocalDate;
  history: StartDayHistory;
  onChange: (filters: Filters) => void;
}

type FilterName = 'month' | 'wallet' | 'category';

const FULL_ROW = 360;
const ROW_CHARACTERS = 31;
const ALL = 'all';
const idOf = (value: string) => (value === ALL ? null : value);

function monthLabel(month: MonthFilter, today: LocalDate, history: StartDayHistory) {
  if (month === 'all') return t('recordHistory.monthAll');
  const period = periodAt(month === 'current' ? today : month, history);
  if (!isCalendarMonth(period)) return periodLabel(period);
  const parts = partsOf(period.start);
  const name = dateNames.months[parts.month - 1];
  return name && parts.year === partsOf(today).year ? name : formatDate(parts, 'monthYear');
}

export function RecordFilters({ filters, today, history, onChange }: RecordFiltersProps) {
  const { width, fontScale } = useWindowDimensions();
  const [open, setOpen] = useState<FilterName | null>(null);
  const wallets = useWallets();
  const categories = useCategories();
  const error = wallets.error ?? categories.error;
  if (error) throw error;

  const { month, walletId, categoryId } = filters;
  const { expense = [], income = [], archived = [] } = categories.data ?? {};
  const wallet = wallets.data?.find(({ id }) => id === walletId);
  const selected = [...expense, ...income, ...archived].find(({ id }) => id === categoryId);
  const hasActive = month !== 'current' || wallet !== undefined || selected !== undefined;
  const monthName = monthLabel(month, today, history);
  const walletName = wallet?.name ?? t('recordHistory.walletAll');
  const categoryName = selected ? nameOfCategory(selected) : t('recordHistory.categoryAll');
  const walletText = wallet ? walletName : t('recordHistory.wallet');
  const categoryText = selected ? categoryName : t('recordHistory.category');
  const characters = monthName.length + walletText.length + categoryText.length;
  const isFullRow =
    width >= FULL_ROW * fontScale && !(wallet && selected) && characters <= ROW_CHARACTERS;
  const close = () => setOpen(null);
  const change = (values: Partial<Filters>) => {
    onChange({ ...filters, ...values });
    close();
  };
  const choicesOf = (list: readonly Category[], detail: string) =>
    list.map((category) => categoryChoice({ ...category, name: nameOfCategory(category) }, detail));
  const chip = (name: FilterName, title: string, value: string, isActive: boolean) => (
    <FilterChip
      label={isActive || name === 'month' ? value : title}
      accessibilityLabel={`${title}, ${value}`}
      isActive={isActive}
      isCompact={hasActive}
      onPress={() => setOpen(name)}
    />
  );

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.row, isFullRow && styles.fits]}
      >
        {chip('month', t('recordHistory.month'), monthName, month !== 'current')}
        {chip('wallet', t('recordHistory.wallet'), walletName, wallet !== undefined)}
        {chip('category', t('recordHistory.category'), categoryName, selected !== undefined)}
      </ScrollView>
      {open === 'month' && (
        <MonthSheet
          today={today}
          history={history}
          selected={month}
          onSelect={(next) => change({ month: next })}
          onClose={close}
        />
      )}
      <ChoiceSheet
        isOpen={open === 'wallet'}
        title={t('recordHistory.wallet')}
        text={t('recordHistory.walletText')}
        closeLabel={t('common.close')}
        choices={[
          {
            value: ALL,
            title: t('recordHistory.walletAll'),
            detail: t('recordHistory.walletAllText'),
            icon: 'wallet',
          },
          ...(wallets.data ?? []).map(({ id, name, type, balance }) => ({
            value: id,
            title: name,
            detailAmount: balanceText(type, balance),
            icon: walletIcons[type],
            tone: type === 'cash' ? ('orange' as const) : ('lilac' as const),
          })),
        ]}
        selected={walletId ?? ALL}
        onSelect={(value) => change({ walletId: idOf(value) })}
        onClose={close}
      />
      <ChoiceSheet
        isOpen={open === 'category'}
        title={t('recordHistory.category')}
        text={t('recordHistory.categoryText')}
        closeLabel={t('common.close')}
        choices={[
          {
            value: ALL,
            title: t('recordHistory.categoryAll'),
            detail: t('recordHistory.categoryAllText'),
            icon: 'category',
          },
          ...choicesOf(expense, t('recordHistory.expense')),
          ...choicesOf(income, t('recordHistory.income')),
        ]}
        selected={categoryId ?? ALL}
        onSelect={(value) => change({ categoryId: idOf(value) })}
        onClose={close}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexGrow: 1, gap: gap.inline, paddingHorizontal: margin.card },
  fits: { width: '100%' },
});
