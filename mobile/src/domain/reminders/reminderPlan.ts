import type { BillData } from '@/domain/bills/billDues';
import type { ReminderDays } from '@/domain/bills/billValues';
import { dueStates } from '@/domain/bills/dueStates';
import { addDays, type LocalDate } from '@/domain/localDate';

export const REMINDER_CHOICES: readonly ReminderDays[] = [0, 1, 3, 7];
export const DEFAULT_REMINDER: ReminderDays = 3;

const ONCE_DEFAULTS: readonly ReminderDays[] = [DEFAULT_REMINDER, 1, 0];
const PLAN_DAYS = 400;
const LONGEST_REMINDER_DAYS = 7;

export interface ReminderMoment {
  readonly today: LocalDate;
  readonly isAfterNine: boolean;
}

export interface ReminderChoice {
  readonly days: ReminderDays;
  readonly remindOn: LocalDate;
  readonly isPast: boolean;
}

export interface Reminder {
  readonly id: string;
  readonly remindOn: LocalDate;
  readonly dueOn: LocalDate;
}

export interface ReminderPlanInput {
  readonly bills: readonly BillData[];
  readonly now: ReminderMoment;
  readonly waiting: ReadonlySet<string>;
  readonly toId: (text: string) => string;
}

const hasPassed = (remindOn: LocalDate, { today, isAfterNine }: ReminderMoment) =>
  remindOn < today || (remindOn === today && isAfterNine);

export function reminderChoices(
  dueDate: LocalDate,
  now: ReminderMoment,
): readonly ReminderChoice[] {
  return REMINDER_CHOICES.map((days) => {
    const remindOn = addDays(dueDate, -days);
    return { days, remindOn, isPast: hasPassed(remindOn, now) };
  });
}

export function defaultOnceReminder(dueDate: LocalDate, now: ReminderMoment): ReminderDays | null {
  return ONCE_DEFAULTS.find((days) => !hasPassed(addDays(dueDate, -days), now)) ?? null;
}

export function reminderPlan({
  bills,
  now,
  waiting,
  toId,
}: ReminderPlanInput): readonly Reminder[] {
  const last = addDays(now.today, PLAN_DAYS);
  const reminders = bills.flatMap((bill) =>
    dueStates(bill, addDays(last, LONGEST_REMINDER_DAYS)).flatMap((due) => {
      if (due.reminder === null || due.isPaid || due.isSkipped || due.date < now.today) return [];
      const remindOn = addDays(due.date, -due.reminder);
      const id = toId(JSON.stringify([bill.id, due.key, remindOn]));
      const isLate = hasPassed(remindOn, now) && !waiting.has(id);
      return remindOn > last || isLate ? [] : [{ id, remindOn, dueOn: due.date }];
    }),
  );
  return reminders.sort(
    (first, second) =>
      first.remindOn.localeCompare(second.remindOn) || first.id.localeCompare(second.id),
  );
}
