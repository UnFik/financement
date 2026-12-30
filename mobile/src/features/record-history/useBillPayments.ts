import { dueStates } from '@/domain/bills/dueStates';
import type { LocalDate } from '@/domain/localDate';
import { useBills } from '@/hooks/queries/useBills';
import { useToday } from '@/hooks/useToday';

export interface BillPaymentOfRecord {
  readonly billName: string;
  readonly dueDate: LocalDate;
  readonly isCounted: boolean;
}

export function useBillPayments(): ReadonlyMap<string, BillPaymentOfRecord> {
  const today = useToday();
  const { data, error } = useBills();
  if (error) throw error;
  return new Map(
    data?.bills.flatMap((bill) =>
      dueStates(bill, today).flatMap((due) =>
        due.payments.map(({ id, values }): [string, BillPaymentOfRecord] => [
          values.record_id,
          {
            billName: due.name,
            dueDate: due.date,
            isCounted: due.counted.some((counted) => counted.id === id),
          },
        ]),
      ),
    ),
  );
}
