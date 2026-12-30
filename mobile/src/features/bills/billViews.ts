import { upcomingDues, lateDues } from '@/domain/bills/billList';
import type { BillData } from '@/domain/bills/billDues';
import { dueStates, type DueState } from '@/domain/bills/dueStates';
import type { MonthKey } from '@/domain/bills/billValues';
import { addDays, type LocalDate } from '@/domain/localDate';
import { sumMoney, type Money } from '@/domain/money';
import type { StartDayHistory } from '@/domain/period';

const DAYS_WITH_THE_NEXT_DATE = 800;

export interface BillRow {
  readonly bill: BillData;
  readonly due: DueState;
}

export interface StoppedBill {
  readonly bill: BillData;
  readonly name: string;
}

export interface BillGroups {
  readonly late: readonly BillRow[];
  readonly upcoming: readonly BillRow[];
  readonly stopped: readonly StoppedBill[];
  readonly unpaid: Money;
}

const isOpen = ({ isPaid, isSkipped }: DueState) => !isPaid && !isSkipped;

export const statesOf = (bill: BillData, today: LocalDate) =>
  dueStates(bill, addDays(today, DAYS_WITH_THE_NEXT_DATE));

const byDate = (first: BillRow, second: BillRow) =>
  first.due.date.localeCompare(second.due.date) ||
  first.bill.values.created_at - second.bill.values.created_at;

export const billName = ({ values }: BillData) => values.terms.at(-1)!.name;

export function billGroups(
  bills: readonly BillData[],
  today: LocalDate,
  history: StartDayHistory,
): BillGroups {
  const late: BillRow[] = [];
  const upcoming: BillRow[] = [];
  const stopped: StoppedBill[] = [];
  for (const bill of bills) {
    const states = statesOf(bill, today);
    late.push(...lateDues(states, today).map((due) => ({ bill, due })));
    upcoming.push(...upcomingDues(bill, today, history).map((due) => ({ bill, due })));
    if (bill.values.stopped_from !== null && !states.some(isOpen)) {
      stopped.push({ bill, name: billName(bill) });
    }
  }
  late.sort(byDate);
  upcoming.sort(byDate);
  const unpaid = sumMoney([...late, ...upcoming].flatMap(({ due }) => due.left ?? []));
  return { late, upcoming, stopped, unpaid };
}

export function shownDue(
  bill: BillData,
  key: MonthKey | undefined,
  today: LocalDate,
): DueState | undefined {
  const states = statesOf(bill, today);
  const asked = states.find((state) => state.key === key);
  if (asked && !asked.isSkipped) return asked;
  return states.find(isOpen) ?? states.filter(({ isPaid }) => isPaid).at(-1);
}

export const historyOf = (bill: BillData, today: LocalDate): readonly DueState[] =>
  statesOf(bill, today)
    .filter(({ counted, isSkipped }) => counted.length > 0 || isSkipped)
    .reverse();

export function dueAfterMovedDate(
  bill: BillData,
  due: DueState,
  today: LocalDate,
): DueState | undefined {
  const isMoved = bill.changes.some(
    ({ due_key, date }) => due_key === due.key && date !== undefined,
  );
  if (!isMoved) return undefined;
  return statesOf(bill, today).find((state) => state.date > due.date && isOpen(state));
}
