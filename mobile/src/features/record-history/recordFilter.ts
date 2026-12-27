import type { FixedNames, RecordFilter, RecordList } from '@/data/records/recordList';
import type { LocalDate } from '@/domain/localDate';
import { periodOf } from '@/domain/period';
import { t } from '@/i18n';

export interface Filters {
  readonly search: string;
}

export const START_DAY = 1;

export const noFilters: Filters = { search: '' };

export const hasFilter = ({ search }: Filters) => search.trim() !== '';

export const toRecordFilter = ({ search }: Filters, today: LocalDate): RecordFilter => ({
  search,
  period: periodOf(today, START_DAY),
});

export const fixedNames = (): FixedNames => ({
  fee: t('recordEntry.feeTitle'),
  adjustment: t('recordHistory.adjustment'),
});

export function countTransactions({ days }: RecordList): number {
  const ids = days.flatMap(({ records }) =>
    records.map(({ record }) => (record.kind === 'fee' ? record.transferId : record.id)),
  );
  return new Set(ids).size;
}
