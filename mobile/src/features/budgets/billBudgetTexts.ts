import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import type { DueState } from '@/domain/bills/dueStates';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney } from '@/domain/money';
import { formatDay, t } from '@/i18n';

export const isFromBills = ({ rule }: PeriodBudget) => rule.typed === null;

export const shortDate = (date: LocalDate, today: LocalDate) =>
  formatDay(partsOf(date), partsOf(today), 'dayMonth');

export function billStatus(dues: readonly DueState[], today: LocalDate): string | null {
  const [unpaid] = dues
    .filter(({ isPaid }) => !isPaid)
    .map(({ date }) => date)
    .sort();
  if (unpaid) return t('budgets.billUnpaid', { date: shortDate(unpaid, today) });
  const paid = dues
    .flatMap(({ counted }) => counted.map(({ paidOn }) => paidOn))
    .sort()
    .at(-1);
  return paid ? t('budgets.billPaid', { date: shortDate(paid, today) }) : null;
}

export function limitLine({ use, rule }: PeriodBudget): string {
  const amount = formatMoney(use.limit);
  return t(rule.isEstimate ? 'budgets.estimate' : 'budgets.limitOf', { amount });
}
