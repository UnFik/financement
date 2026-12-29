import { addDays, partsOf } from '@/domain/localDate';
import type { Period } from '@/domain/period';
import { formatDate, formatDateRange } from '@/i18n';

export function isCalendarMonth({ start, end }: Period): boolean {
  const first = partsOf(start);
  return (
    first.day === 1 && partsOf(addDays(end, 1)).day === 1 && first.month === partsOf(end).month
  );
}

export function periodLabel(period: Period): string {
  const first = partsOf(period.start);
  if (isCalendarMonth(period)) return formatDate(first, 'monthYear');
  return formatDateRange(first, partsOf(period.end));
}
