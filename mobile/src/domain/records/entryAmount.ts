import { isValidEntry, sumMoney, type Money } from '@/domain/money';
import type { AmountProblem, PartsProblem } from './inputError';

export interface EntryPart {
  readonly categoryId: string;
  readonly amount: Money;
}

export function amountProblem(amount: Money): AmountProblem | undefined {
  if (isValidEntry(amount)) return undefined;
  return amount.amount > 0 ? 'too_large' : 'not_positive';
}

export function partsProblem(amount: Money, parts: readonly EntryPart[]): PartsProblem | undefined {
  if (parts.length < 2) return 'too_few';
  if (new Set(parts.map(({ categoryId }) => categoryId)).size < parts.length) {
    return 'category_twice';
  }
  if (!parts.every((part) => isValidEntry(part.amount))) return 'not_positive';
  const sum = sumMoney(
    parts.map((part) => part.amount),
    amount.currency,
  );
  return sum.amount === amount.amount ? undefined : 'sum_different';
}
