import { lateDues } from '@/domain/bills/billList';
import type { BillData } from '@/domain/bills/billDues';
import { dueStates, type DueState } from '@/domain/bills/dueStates';
import { addDays } from '@/domain/localDate';
import { useBills } from '@/hooks/queries/useBills';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';

const DAYS_WITH_THE_NEXT_DATE = 800;

export interface BillStates {
  readonly bill: BillData;
  readonly states: readonly DueState[];
}

export function useBillDues() {
  const today = useToday();
  const { data, error } = useBills();
  const bills: readonly BillStates[] | undefined = data?.bills.map((bill) => ({
    bill,
    states: dueStates(bill, addDays(today, DAYS_WITH_THE_NEXT_DATE)),
  }));
  return { today, bills, history: data?.history, error };
}

export function useBillsBadge() {
  const { today, bills = [] } = useBillDues();
  const count = bills.reduce((sum, { states }) => sum + lateDues(states, today).length, 0);
  return count > 0 ? { count, label: t('home.lateBills', { number: count }) } : undefined;
}
