import {
  changeBill,
  changeBillDue,
  listBills,
  saveBill,
  skipBillDue,
  stopBill,
  takeBillSkipBack,
  type BillChange,
  type BillDueChange,
  type BillDueRef,
  type NewBill,
} from '@/data/bills/bills';
import { payBillDue, type NewPayment } from '@/data/bills/payments';
import type { BuiltInNames } from '@/data/categories/builtInCategories';
import { useData } from '@/hooks/DataProvider';
import { useRead } from './useRead';
import { useSend } from './useSend';

export const useBills = () => useRead(['bills'], listBills);

export function useSaveBill(builtInNames: BuiltInNames) {
  const context = useData();
  return useSend((input: NewBill) => saveBill(context, input, builtInNames));
}

export function useChangeBill(builtInNames: BuiltInNames) {
  const context = useData();
  return useSend((input: BillChange) => changeBill(context, input, builtInNames));
}

export function useChangeBillDue(builtInNames: BuiltInNames) {
  const context = useData();
  return useSend((input: BillDueChange) => changeBillDue(context, input, builtInNames));
}

export function useSkipBillDue() {
  const context = useData();
  return useSend((input: BillDueRef) => skipBillDue(context, input));
}

export function useTakeBillSkipBack() {
  const context = useData();
  return useSend((input: BillDueRef) => takeBillSkipBack(context, input));
}

export function useStopBill() {
  const context = useData();
  return useSend((billId: string) => stopBill(context, billId));
}

export function usePayBillDue() {
  const context = useData();
  return useSend((input: NewPayment) => payBillDue(context, input));
}
