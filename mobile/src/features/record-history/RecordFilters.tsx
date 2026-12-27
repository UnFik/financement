import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { categoryChoice } from '@/components/CategoryPanel';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { walletIcons } from '@/components/WalletPicker';
import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { Category } from '@/data/types';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { useCategories } from '@/hooks/queries/useCategories';
import { useWallets } from '@/hooks/queries/useWallets';
import { builtInCategoryNames, formatDate, t } from '@/i18n';
import { dateNames } from '@/i18n/id';
import { gap } from '@/theme';
import { balanceText } from '@/components/balanceText';
import { FilterChip } from './FilterChip';
import { MonthSheet } from './MonthSheet';
import type { Filters, MonthFilter } from './recordFilter';

interface RecordFiltersProps {
  filters: Filters;
  today: LocalDate;
  onChange: (filters: Filters) => void;
}

type FilterName = 'month' | 'wallet' | 'category';

const ALL = 'all';
const idOf = (value: string) => (value === ALL ? null : value);
const nameOf = (category: Category) => categoryNameOf(category, builtInCategoryNames);

function monthLabel(month: MonthFilter, today: LocalDate) {
  if (month === 'all') return t('recordHistory.monthAll');
  const parts = partsOf(month === 'current' ? today : month);
  const name = dateNames.months[parts.month - 1];
  return name && parts.year === partsOf(today).year ? name : formatDate(parts, 'monthYear');
}

export function RecordFilters({ filters, today, onChange }: RecordFiltersProps) {
  const [open, setOpen] = useState<FilterName | null>(null);
  const wallets = useWallets();
  const categories = useCategories();
  const error = wallets.error ?? categories.error;
  if (error) throw error;

  const { month, walletId, categoryId } = filters;
  const { expense = [], income = [], archived = [] } = categories.data ?? {};
  const wallet = wallets.data?.find(({ id }) => id === walletId);
  const selected = [...expense, ...income, ...archived].find(({ id }) => id === categoryId);
  const close = () => setOpen(null);
  const change = (values: Partial<Filters>) => {
    onChange({ ...filters, ...values });
    close();
  };
  const choicesOf = (list: readonly Category[], detail: string) =>
    list.map((category) => categoryChoice({ ...category, name: nameOf(category) }, detail));
  const chip = (name: FilterName, title: string, value: string, isActive: boolean) => (
    <FilterChip
      label={isActive || name === 'month' ? value : title}
      accessibilityLabel={`${title}, ${value}`}
      isActive={isActive}
      onPress={() => setOpen(name)}
    />
  );

  return (
    <View style={styles.row}>
      {chip('month', t('recordHistory.month'), monthLabel(month, today), month !== 'current')}
      {chip(
        'wallet',
        t('recordHistory.wallet'),
        wallet?.name ?? t('recordHistory.walletAll'),
        wallet !== undefined,
      )}
      {chip(
        'category',
        t('recordHistory.category'),
        selected ? nameOf(selected) : t('recordHistory.categoryAll'),
        selected !== undefined,
      )}
      {open === 'month' && (
        <MonthSheet
          today={today}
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
            detail: balanceText(type, balance),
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
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: gap.inline },
});
