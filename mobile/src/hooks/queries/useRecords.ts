import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { saveAdjustment } from '@/data/records/adjustment';
import { listRecords, type FixedNames, type RecordFilter } from '@/data/records/recordList';
import { changeRecord, getRecord, saveRecord } from '@/data/records/recordRepository';
import {
  getOldestRecordDate,
  getPeriodTotals,
  getWalletTotals,
  hasRecords,
} from '@/data/records/recordTotals';
import { deleteRecord, listDeletedRecords, restoreRecord } from '@/data/records/trash';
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

export const useOldestRecordDate = () => useRead(['oldestRecordDate'], getOldestRecordDate);

export function usePeriodTotals(period: Period | undefined) {
  const context = useData();
  return useQuery({
    queryKey: ['periodTotals', period],
    queryFn: period ? () => getPeriodTotals(context, period) : skipToken,
  });
}

export function useWalletTotals(walletId: string, period: Period | undefined) {
  const context = useData();
  return useQuery({
    queryKey: ['walletTotals', walletId, period],
    queryFn: period ? () => getWalletTotals(context, walletId, period) : skipToken,
  });
}

export const useSaveRecord = () => useWrite(saveRecord);

export const useChangeRecord = () => useWrite(changeRecord);

export const useSaveAdjustment = () => useWrite(saveAdjustment);

export const useDeletedRecords = () => useRead(['deletedRecords'], listDeletedRecords);

export const useDeleteRecord = () => useWrite(deleteRecord);

export const useRestoreRecord = () => useWrite(restoreRecord);
