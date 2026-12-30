import type { BillData } from '@/domain/bills/billDues';
import { installmentProgress, type DueState } from '@/domain/bills/dueStates';
import { monthOf } from '@/domain/bills/schedule';
import type { LocalDate } from '@/domain/localDate';
import { formatMoney, money } from '@/domain/money';
import { t } from '@/i18n';
import { amountKindText, dayText, fullDayText, lastPaidOn, statusText } from './billTexts';
import { statesOf } from './billViews';

export function installmentOf(bill: BillData, due: DueState, today: LocalDate) {
  const total = bill.values.payments;
  if (total === null) return undefined;
  const states = statesOf(bill, today);
  const progress = installmentProgress(states, total);
  const isFinished = progress.paid === total;
  const open = states.find(({ isPaid, isSkipped }) => !isPaid && !isSkipped);
  const shown = due.isPaid ? (open ?? due) : due;
  const number = shown.number ?? progress.current;
  const counts = { paid: progress.paid, partly: progress.partly, open: progress.open };
  return { states, total, number, shown, isFinished, counts };
}

export type Installment = NonNullable<ReturnType<typeof installmentOf>>;

export function countsText({ counts }: Installment): string {
  return t(counts.partly > 0 ? 'bills.installmentPartCounts' : 'bills.installmentCounts', counts);
}

export function titleText({ number, total, shown }: Installment): string {
  const key = shown.isPartlyPaid ? 'bills.installmentRestOf' : 'bills.installmentOf';
  return t(key, { number, total });
}

export function amountText({ shown, isFinished }: Installment, today: LocalDate): string {
  if (isFinished) return t('bills.installmentAllPaid');
  return shown.left ? formatMoney(shown.left) : amountKindText(shown, today);
}

export function lateText({ shown }: Installment, today: LocalDate): string | undefined {
  return !shown.isPaid && shown.date < today ? statusText(shown, today) : undefined;
}

function paidLine({ states, shown, isFinished }: Installment, today: LocalDate) {
  if (isFinished) {
    return { label: t('bills.paidLast'), value: fullDayText(lastPaidOn(shown.counted)) };
  }
  const before = states.find(({ number }) => number === (shown.number ?? 0) - 1);
  if (!shown.isPartlyPaid && before?.isPaid) {
    const paidOn = lastPaidOn(before.counted);
    if (monthOf(paidOn) === monthOf(today)) {
      return {
        label: t('bills.installmentName', { number: before.number! }),
        value: t('bills.installmentPaid', { date: dayText(paidOn, today) }),
      };
    }
  }
  return {
    label: t('bills.paidThisMonth'),
    value: formatMoney(money(shown.paidAmount.amount)),
  };
}

export function installmentLines(installment: Installment, today: LocalDate) {
  const { shown, isFinished } = installment;
  const date = isFinished ? t('bills.noMoreDates') : fullDayText(shown.date);
  return [paidLine(installment, today), { label: t('bills.detailDate'), value: date }];
}
