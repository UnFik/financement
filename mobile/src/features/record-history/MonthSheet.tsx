import { ChoiceSheet } from '@/components/ChoiceSheet';
import { periodLabel } from '@/components/periodNames';
import type { LocalDate } from '@/domain/localDate';
import { periodAt, type StartDayHistory } from '@/domain/period';
import { useOldestRecordDate } from '@/hooks/queries/useRecords';
import { t } from '@/i18n';
import { monthsSince, type MonthFilter } from './recordFilter';

interface MonthSheetProps {
  today: LocalDate;
  history: StartDayHistory;
  selected: MonthFilter;
  onSelect: (month: MonthFilter) => void;
  onClose: () => void;
}

function monthDetail(monthsAgo: number) {
  if (monthsAgo === 0) return t('recordHistory.monthCurrent');
  if (monthsAgo === 1) return t('recordHistory.monthPrevious');
  return t('recordHistory.monthsAgo', { count: monthsAgo });
}

export function MonthSheet({ today, history, selected, onSelect, onClose }: MonthSheetProps) {
  const { data: oldestDate, error } = useOldestRecordDate();
  if (error) throw error;
  if (oldestDate === undefined) return null;

  const current = periodAt(today, history).start;
  const months = monthsSince(oldestDate ?? today, today, history);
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
          title: periodLabel(periodAt(month, history)),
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
