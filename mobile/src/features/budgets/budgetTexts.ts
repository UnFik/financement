import { addDays, partsOf } from '@/domain/localDate';
import type { BudgetUse } from '@/domain/budgets/budgetUse';
import { formatMoney } from '@/domain/money';
import type { Period } from '@/domain/period';
import { formatDate, formatDateRange, t } from '@/i18n';

export function periodLabel({ start, end }: Period): string {
  const first = partsOf(start);
  const isMonth = first.day === 1 && partsOf(addDays(end, 1)).day === 1;
  if (isMonth && first.month === partsOf(end).month) return formatDate(first, 'monthYear');
  return formatDateRange(first, partsOf(end));
}

export const isOver = ({ excess }: BudgetUse) => excess.amount > 0;

export const amountLine = (use: BudgetUse) =>
  isOver(use)
    ? t('budgets.excess', { amount: formatMoney(use.excess) })
    : t('budgets.left', { amount: formatMoney(use.left) });

export const cameBackLine = ({ cameBack }: BudgetUse) =>
  cameBack.amount > 0 ? t('budgets.cameBack', { amount: formatMoney(cameBack) }) : null;

export function percentageMark(use: BudgetUse): string {
  const percentage = use.percentage === null ? '' : `${use.percentage}%`;
  return isOver(use) ? `! ${percentage}`.trim() : percentage;
}
