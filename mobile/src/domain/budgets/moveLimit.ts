import {
  addMoney,
  compareMoney,
  money,
  negateMoney,
  subtractMoney,
  type Money,
} from '@/domain/money';
import { budgetUse, type BudgetUse } from './budgetUse';

export interface CategoryBudget {
  readonly categoryId: string;
  readonly typed: Money;
  readonly moved: Money;
  readonly used: Money;
}

export interface MoveOffer {
  readonly categoryId: string;
  readonly amount: Money;
  readonly sources: readonly CategoryBudget[];
  readonly firstSource: CategoryBudget;
}

export function limitOf({ typed, moved }: Pick<CategoryBudget, 'typed' | 'moved'>): Money {
  return addMoney(typed, moved);
}

export function categoryUse(budget: CategoryBudget): BudgetUse {
  return budgetUse({ limit: limitOf(budget), used: budget.used });
}

export function typeLimit(budget: CategoryBudget, typed: Money): CategoryBudget {
  return { ...budget, typed, moved: money(0, typed.currency) };
}

export function budgetsOverLimit(budgets: readonly CategoryBudget[]): readonly CategoryBudget[] {
  return budgets
    .filter((budget) => categoryUse(budget).excess.amount > 0)
    .sort((first, second) => compareMoney(categoryUse(second).excess, categoryUse(first).excess));
}

export function moveOffer(
  budgets: readonly CategoryBudget[],
  categoryId: string,
): MoveOffer | null {
  const target = budgets.find((budget) => budget.categoryId === categoryId);
  if (!target) return null;
  const { excess } = categoryUse(target);
  if (excess.amount === 0) return null;
  const sources = budgets
    .filter((budget) => budget.categoryId !== categoryId && canGive(budget, excess))
    .sort((first, second) => compareMoney(categoryUse(second).left, categoryUse(first).left));
  const [firstSource] = sources;
  return firstSource ? { categoryId, amount: excess, sources, firstSource } : null;
}

export function moveLimit(
  budgets: readonly CategoryBudget[],
  categoryId: string,
  sourceId: string,
): readonly CategoryBudget[] | null {
  const offer = moveOffer(budgets, categoryId);
  if (!offer?.sources.some((source) => source.categoryId === sourceId)) return null;
  return budgets.map((budget) => {
    if (budget.categoryId === categoryId) return addMoved(budget, offer.amount);
    if (budget.categoryId === sourceId) return addMoved(budget, negateMoney(offer.amount));
    return budget;
  });
}

function canGive(budget: CategoryBudget, amount: Money): boolean {
  const hasSufficientLeft = compareMoney(categoryUse(budget).left, amount) >= 0;
  return hasSufficientLeft && subtractMoney(limitOf(budget), amount).amount >= 0;
}

function addMoved(budget: CategoryBudget, amount: Money): CategoryBudget {
  return { ...budget, moved: addMoney(budget.moved, amount) };
}
