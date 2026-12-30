import type { BillData, BillPayment } from '@/domain/bills/billDues';
import type { DueState } from '@/domain/bills/dueStates';
import { termAt } from '@/domain/bills/schedule';
import { daysBetween, partsOf, type LocalDate } from '@/domain/localDate';
import { formatDate, formatDay, t } from '@/i18n';

export const dayText = (date: LocalDate, today: LocalDate) =>
  formatDay(partsOf(date), partsOf(today), 'dayMonth');

export const fullDayText = (date: LocalDate) => formatDate(partsOf(date), 'dayMonthYear');

export const lastPaidOn = (counted: readonly BillPayment[]) =>
  counted
    .map(({ paidOn }) => paidOn)
    .sort()
    .at(-1)!;

export function upcomingLine({ values }: BillData, due: DueState, today: LocalDate): string {
  const kind =
    due.kind === 'monthly' && values.payments !== null && due.number !== null
      ? t('bills.installment', { number: due.number, total: values.payments })
      : t(`bills.${due.kind}Kind`);
  return `${dayText(due.date, today)} · ${kind}`;
}

export const lateLine = (due: DueState, today: LocalDate) =>
  t('bills.lateLine', { days: daysBetween(due.date, today), date: dayText(due.date, today) });

export function statusText(due: DueState, today: LocalDate): string {
  if (due.isPaid) return t('bills.paidOn', { date: dayText(lastPaidOn(due.counted), today) });
  const days = daysBetween(today, due.date);
  if (days < 0) return t('bills.lateMark', { days: -days });
  const left = days === 0 ? t('bills.dueToday') : t('bills.left', { days });
  return due.isPartlyPaid ? t('bills.unpaidStatus', { left }) : left;
}

export function scheduleText({ values }: BillData, due: DueState): string {
  const { kind, day, first } = termAt(values.terms, due.key);
  if (kind === 'once') return t('bills.onceSchedule');
  if (kind === 'monthly') return t('bills.monthlySchedule', { day });
  const month = Number(first.slice(5));
  const date = formatDate({ year: 0, month, day, weekday: 1 }, 'dayLongMonth');
  return t('bills.yearlySchedule', { date });
}

export function amountKindText(due: DueState, today: LocalDate): string {
  if (!due.isChanging) return t('bills.fixedAmount');
  if (due.isEstimate && due.date >= today) return t('bills.estimate');
  return t(due.kind === 'monthly' ? 'bills.changingEachMonth' : 'bills.changingAmount');
}
