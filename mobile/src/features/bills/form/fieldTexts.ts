import type { BillSchedule } from '@/data/bills/bills';
import { daysBetween, partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, zeroMoney } from '@/domain/money';
import { formatDate, t } from '@/i18n';
import { dateNames } from '@/i18n/id';
import type { BillDraft } from './billDraft';

const SHORT_MONTH_DAY = 29;

export function amountField({ amount, isChanging, budget, schedule }: BillDraft) {
  const label = t('billForm.amountLabel');
  if (!isChanging) {
    const value = t('billForm.amountFixed', { amount: formatMoney(amount ?? zeroMoney) });
    return { label, value };
  }
  if (budget.type === 'none') return { label, value: t('billForm.amountCardValue') };
  const changing = {
    once: t('billForm.amountChangingOnce'),
    monthly: t('billForm.amountChangingMonthly'),
    yearly: t('billForm.amountChangingYearly'),
  };
  return {
    label: amount
      ? t('billForm.amountEstimateLabel', { amount: formatMoney(amount) })
      : t('billForm.amountPayLabel'),
    value: changing[schedule.kind],
  };
}

export function scheduleField(schedule: BillSchedule, dueDate: LocalDate, today: LocalDate) {
  const days = daysBetween(today, dueDate);
  const daysLabel =
    days > 0
      ? t('billForm.scheduleDays', { days })
      : t(days === 0 ? 'billForm.scheduleToday' : 'billForm.scheduleLabel');
  if (schedule.kind === 'once') {
    const date = formatDate(partsOf(schedule.date), 'dayMonthYear');
    return { label: daysLabel, value: t('billForm.onceValue', { date }) };
  }
  if (schedule.kind === 'monthly') {
    return {
      label: schedule.day >= SHORT_MONTH_DAY ? t('billForm.scheduleShortMonth') : daysLabel,
      value: t('billForm.monthlyValue', { day: schedule.day }),
    };
  }
  const date = `${schedule.day} ${dateNames.months[schedule.month - 1]}`;
  return { label: t('billForm.scheduleLabel'), value: t('billForm.yearlyValue', { date }) };
}
