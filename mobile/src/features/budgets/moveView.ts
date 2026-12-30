import type { PeriodBudget } from '@/data/budgets/periodBudgets';
import { billMoveOffer } from '@/domain/bills/billLimits';
import { budgetsOverLimit, type CategoryBudget, type MoveOffer } from '@/domain/budgets/moveLimit';
import { subtractMoney } from '@/domain/money';

export const toCategoryBudgets = (budgets: readonly PeriodBudget[]): readonly CategoryBudget[] =>
  budgets.map(({ category, typed, use }) => ({
    categoryId: category.id,
    typed,
    moved: subtractMoney(use.limit, typed),
    used: use.used,
  }));

export function sourceOffer(
  budgets: readonly PeriodBudget[],
  categoryId: string,
): MoveOffer | null {
  const found = billMoveOffer(
    budgets.map(({ rule }) => rule),
    categoryId,
  );
  if (!found) return null;
  const all = toCategoryBudgets(budgets);
  const sources = found.sources.map((source) =>
    all.find((budget) => budget.categoryId === source.categoryId)!,
  );
  return { categoryId, amount: found.amount, sources, firstSource: sources[0]! };
}

export function coverOffer(budgets: readonly PeriodBudget[]) {
  const withOwnLimit = budgets.filter(({ rule }) => rule.typed !== null);
  const over = budgetsOverLimit(toCategoryBudgets(withOwnLimit));
  const offers = over.map(({ categoryId }) => sourceOffer(budgets, categoryId));
  const offer = offers.find((found): found is MoveOffer => found !== null) ?? null;
  return { offer, largest: over[0] ?? null };
}
