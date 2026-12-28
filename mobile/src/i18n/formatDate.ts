import { dateNames, texts } from './id';
import { t } from './translate';

export interface DateParts {
  year: number;
  month: number;
  day: number;
  weekday: number;
}

export type DateFormat = Exclude<keyof typeof texts.dates, 'range' | 'rangeInMonth'>;

function nameAt(names: readonly string[], position: number) {
  const name = names[position - 1];
  if (name === undefined) throw new RangeError('The part of the date is out of range.');
  return name;
}

export function formatDate({ year, month, day, weekday }: DateParts, format: DateFormat) {
  return t(`dates.${format}`, {
    year,
    day,
    month: nameAt(dateNames.months, month),
    shortMonth: nameAt(dateNames.shortMonths, month),
    weekday: nameAt(dateNames.weekdays, weekday),
    shortWeekday: nameAt(dateNames.shortWeekdays, weekday),
  });
}

export function formatDay(
  date: DateParts,
  today: DateParts,
  format: 'dayMonth' | 'dayLongMonth' | 'shortWeekday',
) {
  return formatDate(date, date.year === today.year ? format : `${format}Year`);
}

export function formatDateRange(
  start: DateParts,
  end: DateParts,
  format: 'dayMonth' | 'dayMonthYear' = 'dayMonth',
) {
  const endText = formatDate(end, format);
  if (start.year !== end.year) {
    return t('dates.range', { start: formatDate(start, format), end: endText });
  }
  if (start.month !== end.month) {
    return t('dates.range', { start: formatDate(start, 'dayMonth'), end: endText });
  }
  if (start.day !== end.day) {
    return t('dates.rangeInMonth', { startDay: start.day, end: endText });
  }
  return endText;
}
