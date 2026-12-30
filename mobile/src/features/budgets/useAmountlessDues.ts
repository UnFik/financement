import type { DueState } from '@/domain/bills/dueStates';
import type { Period } from '@/domain/period';
import { useBillDues } from '@/hooks/useBillDues';

export function useAmountlessDues(period: Period | undefined) {
  const { bills, error } = useBillDues();
  const states = bills?.flatMap((found) => found.states) ?? [];
  const amountless = new Map<string, DueState[]>();
  for (const due of period ? states : []) {
    const { categoryId, date, amount, isSkipped } = due;
    if (categoryId === null || amount !== null || isSkipped) continue;
    if (date < period!.start || date > period!.end) continue;
    amountless.set(categoryId, [...(amountless.get(categoryId) ?? []), due]);
  }
  const wasPaidBefore = ({ billId, key }: DueState) =>
    states.some((due) => due.billId === billId && due.key < key && due.counted.length > 0);
  return { amountless, wasPaidBefore, isLoading: !bills, error };
}
