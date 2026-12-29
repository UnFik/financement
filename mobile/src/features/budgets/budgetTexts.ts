import type { BudgetUse } from '@/domain/budgets/budgetUse';
import { formatMoney } from '@/domain/money';
import { t } from '@/i18n';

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
