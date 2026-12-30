import type { BillData } from '@/domain/bills/billDues';
import type { DueState } from '@/domain/bills/dueStates';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, type Money } from '@/domain/money';
import { periodAt, type StartDayHistory } from '@/domain/period';
import { statesOf } from '@/features/bills/billViews';
import { formatDateRange, t } from '@/i18n';

export const installmentNumber = ({ values }: BillData, due: DueState) =>
  values.payments !== null && due.kind === 'monthly' ? due.number : null;

export function amountHint(bill: BillData, due: DueState, today: LocalDate): string {
  const last = statesOf(bill, today)
    .filter(({ isPaid, key }) => isPaid && key < due.key)
    .at(-1)?.amount;
  if (last) return t('billPayment.lastAmount', { amount: formatMoney(last) });
  if (due.amount) return t('billPayment.estimate', { amount: formatMoney(due.amount) });
  return t('billPayment.noLastAmount');
}

export function periodText(due: DueState, amount: Money, history: StartDayHistory): string {
  const { start, end } = periodAt(due.date, history);
  return t('billPayment.inPeriod', {
    amount: formatMoney(amount),
    period: formatDateRange(partsOf(start), partsOf(end)),
  });
}
