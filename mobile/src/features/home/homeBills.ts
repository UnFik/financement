import { lateDues } from '@/domain/bills/billList';
import type { DueState } from '@/domain/bills/dueStates';
import { addDays, partsOf, type LocalDate } from '@/domain/localDate';
import { sumMoney } from '@/domain/money';
import { periodAfter, periodAt, type StartDayHistory } from '@/domain/period';
import type { BillStates } from '@/hooks/useBillDues';

const DAYS_IN_A_WEEK = 7;

export interface HomeDue {
  readonly billId: string;
  readonly createdAt: number;
  readonly due: DueState;
}

const isOpen = ({ isPaid, isSkipped }: DueState) => !isPaid && !isSkipped;

const byDate = (first: HomeDue, second: HomeDue) =>
  first.due.date.localeCompare(second.due.date) || first.createdAt - second.createdAt;

export function homeBills(
  bills: readonly BillStates[],
  today: LocalDate,
  history: StartDayHistory,
) {
  const nextEnd = periodAfter(periodAt(today, history), history).end;
  const open = bills
    .flatMap(({ bill, states }) =>
      states
        .filter(isOpen)
        .map((due) => ({ billId: bill.id, createdAt: bill.values.created_at, due })),
    )
    .sort(byDate);
  const late = bills
    .flatMap(({ bill, states }) =>
      lateDues(states, today).map((due) => ({
        billId: bill.id,
        createdAt: bill.values.created_at,
        due,
      })),
    )
    .sort(byDate);
  const coming = open.filter(({ due }) => due.date >= today && due.date <= nextEnd);
  const monday = addDays(today, 1 - partsOf(today).weekday);
  const week = Array.from({ length: DAYS_IN_A_WEEK }, (_, index) => {
    const date = addDays(monday, index);
    return { date, count: open.filter(({ due }) => due.date === date).length };
  });
  return {
    late,
    coming,
    comingTotal: sumMoney(coming.flatMap(({ due }) => due.left ?? [])),
    week: coming.length > 0 || week.some(({ count }) => count > 0) ? week : null,
  };
}
