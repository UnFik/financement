import type { BillDueChange, BillSchedule } from '@/data/bills/bills';
import type { BillData } from '@/domain/bills/billDues';
import type { MonthKey } from '@/domain/bills/billValues';
import { smallestPaymentCount, type DueState } from '@/domain/bills/dueStates';
import { dayInMonth, monthOf, termAt } from '@/domain/bills/schedule';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import { shownDue, statesOf } from '@/features/bills/billViews';
import { billInput, type BillDraft } from '@/features/bills/form/billDraft';

export interface EditedBill {
  readonly due: DueState;
  readonly start: BillDraft;
  readonly waitingDate: LocalDate;
  readonly smallestPayments: number;
}

function scheduleOf({ values }: BillData, due: DueState): BillSchedule {
  const { kind, day, first } = termAt(values.terms, due.key);
  if (kind === 'once') return { kind, date: due.date };
  if (kind === 'monthly') return { kind, day };
  return { kind, month: Number(first.slice(5)), day };
}

function estimateOf(due: DueState, states: readonly DueState[]): Money | null {
  if (due.isEstimate) return due.amount;
  const later = states.find(({ key, isEstimate }) => key >= due.key && isEstimate);
  if (later) return later.amount;
  return due.termAmount === null ? null : money(due.termAmount);
}

function amountOf(due: DueState, states: readonly DueState[]): Money | null {
  if (due.isChanging) return estimateOf(due, states);
  const amount = due.ownAmount ?? due.termAmount;
  return amount === null ? null : money(amount);
}

export function editedBill(
  bill: BillData,
  key: MonthKey | undefined,
  today: LocalDate,
): EditedBill {
  const states = statesOf(bill, today);
  const due = shownDue(bill, key, today) ?? states.at(-1)!;
  const { categoryId } = due;
  const waiting = due.isPaid
    ? states.find(({ isPaid, isSkipped }) => !isPaid && !isSkipped)
    : undefined;
  return {
    due,
    waitingDate: waiting?.date ?? due.date,
    smallestPayments: Math.max(1, smallestPaymentCount(states)),
    start: {
      name: due.name,
      amount: amountOf(due, states),
      isChanging: due.isChanging,
      schedule: scheduleOf(bill, due),
      payments: bill.values.payments,
      budget: categoryId === null ? { type: 'none' } : { type: 'existing', categoryId },
      reminder: due.reminder,
      addsToLimit: due.addsToLimit,
    },
  };
}

export const changesLaterDates = (start: BillDraft, draft: BillDraft) =>
  draft.isChanging !== start.isChanging ||
  draft.schedule.kind !== start.schedule.kind ||
  draft.payments !== start.payments;

function dateFor({ date }: DueState, start: BillSchedule, next: BillSchedule): LocalDate {
  if (next === start || start.kind === 'once' || next.kind === 'once') return date;
  if (next.kind === 'monthly') return dayInMonth(monthOf(date), next.day);
  const month = String(next.month).padStart(2, '0');
  return dayInMonth(`${partsOf(date).year}-${month}` as MonthKey, next.day);
}

export function dueChange(
  billId: string,
  { due, start }: EditedBill,
  draft: BillDraft,
  newCategoryId: string,
): BillDueChange {
  const { name, amount, budget, addsToLimit, reminder } = billInput(
    draft,
    newCategoryId,
    draft.reminder ?? null,
  );
  return {
    billId,
    key: due.key,
    name,
    amount: draft.isChanging ? null : amount,
    budget,
    addsToLimit,
    reminder,
    date: dateFor(due, start.schedule, draft.schedule),
  };
}
