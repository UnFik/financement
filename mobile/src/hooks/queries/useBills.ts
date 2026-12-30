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
import { deleteRecord } from '@/data/records/trash';
import { listBillQuestionItems } from '@/data/sync/billQuestions';
import type { WriteEffects } from '@/data/types';
import { useData } from '@/hooks/DataProvider';
import { useRead } from './useRead';
import { useSend } from './useSend';

export const useBills = () => useRead(['bills'], listBills);

export const useBillQuestionItems = () =>
  useRead(['billQuestionItems'], ({ database }) => listBillQuestionItems(database));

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

export function usePayBillDue(onPaid?: (effects: WriteEffects) => void) {
  const context = useData();
  return useSend(async (input: NewPayment) => {
    const effects = await payBillDue(context, input);
    onPaid?.(effects);
    return effects;
  });
}

export function useTakeBillPaymentBack(onTakenBack: (effects: WriteEffects) => void) {
  const context = useData();
  return useSend(async (recordId: string) => {
    const effects = await deleteRecord(context, recordId);
    onTakenBack(effects);
    return effects;
  });
}
