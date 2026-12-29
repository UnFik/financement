import type { FixedNames, RecordFilter, RecordList } from '@/data/records/recordList';
import type { LocalDate } from '@/domain/localDate';
import { periodAt, periodBefore, type Period, type StartDayHistory } from '@/domain/period';
import { t } from '@/i18n';

export type MonthFilter = 'current' | 'all' | LocalDate;

export interface Filters {
  readonly search: string;
  readonly month: MonthFilter;
  readonly walletId: string | null;
  readonly categoryId: string | null;
}

const FEWEST_MONTHS = 3;

export const noFilters: Filters = {
  search: '',
  month: 'current',
  walletId: null,
  categoryId: null,
};

export const hasFilter = ({ search, month, walletId, categoryId }: Filters) =>
  search.trim() !== '' || month !== 'current' || walletId !== null || categoryId !== null;

function periodOfFilter(
  month: MonthFilter,
  today: LocalDate,
  history: StartDayHistory,
): Period | null {
  if (month === 'all') return null;
  return periodAt(month === 'current' ? today : month, history);
}

export const toRecordFilter = (
  { search, month, walletId, categoryId }: Filters,
  today: LocalDate,
  history: StartDayHistory,
): RecordFilter => ({
  search,
  period: periodOfFilter(month, today, history),
  walletId,
  categoryId,
});

export const fixedNames = (): FixedNames => ({
  fee: t('recordEntry.feeTitle'),
  adjustment: t('recordHistory.adjustment'),
});

export function countTransactions({ days }: RecordList): number {
  const ids = days.flatMap(({ records }) =>
    records.map(({ record }) => (record.kind === 'fee' ? record.transferId : record.id)),
  );
  return new Set(ids).size + days.reduce((count, { refunds }) => count + refunds.length, 0);
}

export function monthsSince(
  firstDate: LocalDate,
  today: LocalDate,
  history: StartDayHistory,
): LocalDate[] {
  const months: LocalDate[] = [];
  let period = periodAt(today, history);
  while (months.length < FEWEST_MONTHS || period.end >= firstDate) {
    months.push(period.start);
    period = periodBefore(period, history);
  }
  return months;
}
