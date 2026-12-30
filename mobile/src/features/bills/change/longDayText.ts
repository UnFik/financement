import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatDate } from '@/i18n';

export const longDayText = (date: LocalDate) => formatDate(partsOf(date), 'dayLongMonthYear');
