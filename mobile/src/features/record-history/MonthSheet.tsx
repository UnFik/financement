import { ChoiceSheet } from '@/components/ChoiceSheet';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { periodOf } from '@/domain/period';
import { useRecords } from '@/hooks/queries/useRecords';
import { formatDate, t } from '@/i18n';
import { fixedNames, monthsSince, START_DAY, type MonthFilter } from './recordFilter';

interface MonthSheetProps {
  today: LocalDate;
  selected: MonthFilter;
  onSelect: (month: MonthFilter) => void;
  onClose: () => void;
}

function monthDetail(monthsAgo: number) {
  if (monthsAgo === 0) return t('recordHistory.monthCurrent');
  if (monthsAgo === 1) return t('recordHistory.monthPrevious');
  return t('recordHistory.monthsAgo', { count: monthsAgo });
}

export function MonthSheet({ today, selected, onSelect, onClose }: MonthSheetProps) {
  const { data, error, isPlaceholderData } = useRecords({ period: null }, fixedNames());
  if (error) throw error;
  if (!data || isPlaceholderData) return null;

  const current = periodOf(today, START_DAY).start;
  const months = monthsSince(data.days.at(-1)?.date ?? today, today);
  return (
    <ChoiceSheet<MonthFilter>
      isOpen
      title={t('recordHistory.month')}
      text={t('recordHistory.monthText')}
      closeLabel={t('common.close')}
      choices={[
        {
          value: 'all',
          title: t('recordHistory.monthAll'),
          detail: t('recordHistory.monthAllText'),
          icon: 'calendar',
        },
        ...months.map((month, index) => ({
          value: month,
          title: formatDate(partsOf(month), 'monthYear'),
          detail: monthDetail(index),
          icon: 'calendar' as const,
        })),
      ]}
      selected={selected === 'current' ? current : selected}
      onSelect={(month) => onSelect(month === current ? 'current' : month)}
      onClose={onClose}
    />
  );
}
