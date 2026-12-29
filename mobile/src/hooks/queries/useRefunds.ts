import {
  changeRefund,
  deleteRefund,
  getExpenseRefunds,
  listDeletedRefunds,
  restoreRefund,
  saveRefund,
} from '@/data/records/refunds';
import { useRead } from './useRead';
import { useWrite } from './useWrite';

export const useExpenseRefunds = (expenseId: string) =>
  useRead(['expenseRefunds', expenseId], (data) => getExpenseRefunds(data, expenseId));

export const useDeletedRefunds = () => useRead(['deletedRefunds'], listDeletedRefunds);

export const useSaveRefund = () => useWrite(saveRefund);

export const useChangeRefund = () => useWrite(changeRefund);

export const useDeleteRefund = () => useWrite(deleteRefund);

export const useRestoreRefund = () => useWrite(restoreRefund);
