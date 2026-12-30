import type { BillInput, BillSchedule } from '@/data/bills/bills';
import type { BudgetChoice } from '@/data/bills/billBudget';
import type { ReminderDays } from '@/domain/bills/billValues';
import { dateOfKey, firstSchedule, onceSchedule } from '@/domain/bills/schedule';
import type { LocalDate } from '@/domain/localDate';
import type { Money } from '@/domain/money';
import {
  DEFAULT_REMINDER,
  defaultOnceReminder,
  type ReminderMoment,
} from '@/domain/reminders/reminderPlan';

export type DraftBudget =
  | { readonly type: 'new' }
  | { readonly type: 'existing'; readonly categoryId: string }
  | { readonly type: 'none' };

export interface BillDraft {
  readonly name: string;
  readonly amount: Money | null;
  readonly isChanging: boolean;
  readonly schedule: BillSchedule;
  readonly payments: number | null;
  readonly budget: DraftBudget;
  readonly reminder: ReminderDays | null | undefined;
  readonly addsToLimit: boolean | null;
}

export function firstDueDate(schedule: BillSchedule, today: LocalDate): LocalDate {
  if (schedule.kind === 'once') return dateOfKey(onceSchedule(schedule.date), monthKey(schedule));
  const rule = firstSchedule(schedule, today);
  return dateOfKey(rule, rule.first);
}

const monthKey = ({ date }: { date: LocalDate }) => onceSchedule(date).first;

export function reminderOf(
  { reminder, schedule }: BillDraft,
  dueDate: LocalDate,
  moment: ReminderMoment,
): ReminderDays | null {
  if (reminder !== undefined) return reminder;
  return schedule.kind === 'once' ? defaultOnceReminder(dueDate, moment) : DEFAULT_REMINDER;
}

export function billInput(
  draft: BillDraft,
  newCategoryId: string,
  reminder: ReminderDays | null,
): BillInput {
  const { name, isChanging, schedule, payments, budget, addsToLimit } = draft;
  const choice: BudgetChoice =
    budget.type === 'new' ? { type: 'new', categoryId: newCategoryId } : budget;
  return {
    name,
    isChanging,
    amount: draft.amount?.amount === 0 && isChanging ? null : draft.amount,
    budget: choice,
    addsToLimit: addsToLimit !== false,
    reminder,
    schedule,
    payments: schedule.kind === 'monthly' ? payments : null,
  };
}
