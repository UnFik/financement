import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { listRecords, type FixedNames, type RecordFilter } from '@/data/records/recordList';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { getPeriodTotals, getWalletTotals, hasRecords } from '@/data/records/recordTotals';
import type { Period } from '@/domain/period';
import { useData } from '@/hooks/DataProvider';
import { useRead } from './useRead';
import { useWrite } from './useWrite';

export function useRecords(filter: RecordFilter, fixedNames: FixedNames) {
  const context = useData();
  return useQuery({
    queryKey: ['records', filter, fixedNames],
    queryFn: () => listRecords(context, filter, fixedNames),
    placeholderData: keepPreviousData,
  });
}

export const useRecord = (id: string) => useRead(['record', id], (data) => getRecord(data, id));

export const useHasRecords = () => useRead(['hasRecords'], hasRecords);

export const usePeriodTotals = (period: Period) =>
  useRead(['periodTotals', period], (data) => getPeriodTotals(data, period));

export const useWalletTotals = (walletId: string, period: Period) =>
  useRead(['walletTotals', walletId, period], (data) => getWalletTotals(data, walletId, period));

export const useSaveRecord = () => useWrite(saveRecord);
