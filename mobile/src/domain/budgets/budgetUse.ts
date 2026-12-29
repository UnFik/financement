import {
  addMoney,
  compareMoney,
  money,
  multiplyByFraction,
  negateMoney,
  subtractMoney,
  sumMoney,
  zeroMoney,
  type Money,
} from '@/domain/money';
import type { EntryPart } from '@/domain/records/entryAmount';

export type BudgetLevel = 'below' | 'near' | 'reached';

export interface LimitUse {
  readonly limit: Money;
  readonly used: Money;
}

export interface BudgetUse extends LimitUse {
  readonly left: Money;
  readonly excess: Money;
  readonly cameBack: Money;
  readonly percentage: number | null;
  readonly level: BudgetLevel;
}

export function usedByCategory(
  expenses: readonly EntryPart[],
  refunds: readonly EntryPart[],
): ReadonlyMap<string, Money> {
  const returned = refunds.map((part) => ({ ...part, amount: negateMoney(part.amount) }));
  const used = new Map<string, Money>();
  for (const { categoryId, amount } of [...expenses, ...returned]) {
    const before = used.get(categoryId);
    used.set(categoryId, before ? addMoney(before, amount) : amount);
  }
  return used;
}

export function budgetUse({ limit, used }: LimitUse): BudgetUse {
  const left = subtractMoney(limit, used);
  const zero = money(0, limit.currency);
  return {
    limit,
    used,
    left: left.amount > 0 ? left : zero,
    excess: left.amount < 0 ? negateMoney(left) : zero,
    cameBack: used.amount < 0 ? negateMoney(used) : zero,
    percentage: percentageOf(limit, used),
    level: levelOf(limit, used),
  };
}

export function totalUse(budgets: readonly LimitUse[]): BudgetUse {
  const currency = budgets[0]?.limit.currency ?? zeroMoney.currency;
  return budgetUse({
    limit: sumMoney(
      budgets.map(({ limit }) => limit),
      currency,
    ),
    used: sumMoney(
      budgets.map(({ used }) => used),
      currency,
    ),
  });
}

function percentageOf(limit: Money, used: Money): number | null {
  if (used.amount <= 0) return 0;
  if (limit.amount === 0) return null;
  return multiplyByFraction(money(100), used.amount, limit.amount).amount;
}

function levelOf(limit: Money, used: Money): BudgetLevel {
  if (used.amount <= 0) return 'below';
  if (compareMoney(used, limit) >= 0) return 'reached';
  return BigInt(used.amount) * 5n >= BigInt(limit.amount) * 4n ? 'near' : 'below';
}
