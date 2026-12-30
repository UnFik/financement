import {
  budgetUse,
  totalUse,
  usedByCategory,
  type BudgetLevel,
  type BudgetUse,
} from '@/domain/budgets/budgetUse';
import type { LocalDate } from '@/domain/localDate';
import { addMoney, compareMoney, money, sumMoney, zeroMoney, type Money } from '@/domain/money';
import type { Period } from '@/domain/period';
import type { EntryPart } from '@/domain/records/entryAmount';
import type { DueState } from './dueStates';

export interface UserLimit {
  readonly categoryId: string;
  readonly typed: Money | null;
  readonly moved: Money;
}

export interface BillShare {
  readonly all: Money;
  readonly added: Money;
  readonly unpaid: Money;
  readonly isEstimate: boolean;
}

export interface BillBudget extends UserLimit {
  readonly billed: Money;
  readonly unpaid: Money;
  readonly isEstimate: boolean;
  readonly used: Money;
  readonly limit: Money;
  readonly isOnlyBills: boolean;
}

export interface DatedExpense extends EntryPart {
  readonly date: LocalDate;
  readonly dueDate: LocalDate | null;
}

export interface DatedRefund extends EntryPart {
  readonly date: LocalDate;
}

export interface BillMoveOffer {
  readonly categoryId: string;
  readonly amount: Money;
  readonly sources: readonly BillBudget[];
  readonly firstSource: BillBudget;
}

export interface BillBudgetTotals {
  readonly total: BudgetUse;
  readonly fromBills: Money;
}

const isInside = (date: LocalDate, { start, end }: Period) => date >= start && date <= end;

const noShare: BillShare = {
  all: zeroMoney,
  added: zeroMoney,
  unpaid: zeroMoney,
  isEstimate: false,
};

export function billShares(
  dues: readonly DueState[],
  period: Period,
): ReadonlyMap<string, BillShare> {
  const shares = new Map<string, BillShare>();
  for (const { date, isSkipped, categoryId, amount, left, isEstimate, addsToLimit } of dues) {
    if (isSkipped || categoryId === null || amount === null || !isInside(date, period)) continue;
    const before = shares.get(categoryId) ?? noShare;
    shares.set(categoryId, {
      all: addMoney(before.all, amount),
      added: addsToLimit ? addMoney(before.added, amount) : before.added,
      unpaid: addMoney(before.unpaid, left ?? zeroMoney),
      isEstimate: before.isEstimate || isEstimate,
    });
  }
  return shares;
}

export function usedInPeriod(
  expenses: readonly DatedExpense[],
  refunds: readonly DatedRefund[],
  period: Period,
): ReadonlyMap<string, Money> {
  return usedByCategory(
    expenses.filter(({ date, dueDate }) => isInside(dueDate ?? date, period)),
    refunds.filter(({ date }) => isInside(date, period)),
  );
}

export function categoriesWithOtherExpense(
  expenses: readonly DatedExpense[],
  period: Period,
): ReadonlySet<string> {
  return new Set(
    expenses
      .filter(({ date, dueDate }) => dueDate === null && isInside(date, period))
      .map(({ categoryId }) => categoryId),
  );
}

export function billBudgets(
  limits: readonly UserLimit[],
  shares: ReadonlyMap<string, BillShare>,
  used: ReadonlyMap<string, Money>,
  withOtherExpense: ReadonlySet<string>,
): readonly BillBudget[] {
  const typed = new Map(limits.map((limit) => [limit.categoryId, limit]));
  const categories = new Set([...typed.keys(), ...shares.keys()]);
  return [...categories].flatMap((categoryId) => {
    const own = typed.get(categoryId) ?? { categoryId, typed: null, moved: zeroMoney };
    const share = shares.get(categoryId);
    if (own.typed === null && !share) return [];
    const { all, added, unpaid, isEstimate } = share ?? noShare;
    const limit = own.typed === null ? all : sumMoney([own.typed, own.moved, added]);
    const spent = used.get(categoryId) ?? zeroMoney;
    const isOnlyBills = own.typed === null && !withOtherExpense.has(categoryId);
    return [{ ...own, billed: all, unpaid, isEstimate, used: spent, limit, isOnlyBills }];
  });
}

export function amountToGive({ typed, moved, unpaid, limit, used }: BillBudget): Money {
  if (typed === null) return zeroMoney;
  const free = budgetUse({ limit, used }).left.amount - unpaid.amount;
  return money(Math.max(Math.min(free, addMoney(typed, moved).amount), 0), typed.currency);
}

export function billMoveOffer(
  budgets: readonly BillBudget[],
  categoryId: string,
): BillMoveOffer | null {
  const target = budgets.find((budget) => budget.categoryId === categoryId);
  if (!target || target.typed === null) return null;
  const { excess } = budgetUse(target);
  if (excess.amount === 0) return null;
  const sources = budgets
    .filter(
      (budget) =>
        budget.categoryId !== categoryId && compareMoney(amountToGive(budget), excess) >= 0,
    )
    .sort((first, second) => compareMoney(budgetUse(second).left, budgetUse(first).left));
  const [firstSource] = sources;
  return firstSource ? { categoryId, amount: excess, sources, firstSource } : null;
}

export function offersLimit(budget: BillBudget): boolean {
  return budget.typed === null && budgetUse(budget).excess.amount > 0;
}

export function warningLevel(budget: BillBudget): BudgetLevel {
  const { excess, level } = budgetUse(budget);
  return budget.isOnlyBills && excess.amount === 0 ? 'below' : level;
}

export function budgetsThatNeedAction(budgets: readonly BillBudget[]): readonly BillBudget[] {
  const rank = (budget: BillBudget) => {
    const { level, percentage } = budgetUse(budget);
    return { isReached: Number(level === 'reached'), percentage: percentage ?? Infinity };
  };
  return budgets
    .filter((budget) => warningLevel(budget) !== 'below')
    .sort((first, second) => {
      const before = rank(first);
      const after = rank(second);
      return after.isReached - before.isReached || after.percentage - before.percentage || 0;
    });
}

export function billBudgetTotals(budgets: readonly BillBudget[]): BillBudgetTotals {
  return {
    total: totalUse(budgets),
    fromBills: sumMoney(budgets.filter(({ typed }) => typed === null).map(({ limit }) => limit)),
  };
}
