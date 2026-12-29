import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import {
  budgetsOverLimit,
  moveOffer,
  type CategoryBudget,
  type MoveOffer,
} from '@/domain/budgets/moveLimit';
import { subtractMoney } from '@/domain/money';

export const toCategoryBudgets = (budgets: readonly PeriodBudget[]): readonly CategoryBudget[] =>
  budgets.map(({ category, typed, use }) => ({
    categoryId: category.id,
    typed,
    moved: subtractMoney(use.limit, typed),
    used: use.used,
  }));

export const sourceOffer = (budgets: readonly PeriodBudget[], categoryId: string) =>
  moveOffer(toCategoryBudgets(budgets), categoryId);

export function coverOffer(budgets: readonly PeriodBudget[]) {
  const all = toCategoryBudgets(budgets);
  const over = budgetsOverLimit(all);
  const offers = over.map(({ categoryId }) => moveOffer(all, categoryId));
  const offer = offers.find((found): found is MoveOffer => found !== null) ?? null;
  return { offer, largest: over[0] ?? null };
}
