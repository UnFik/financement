import type { LocalDate } from '@/domain/localDate';
import { compareMoney, subtractMoney, sumMoney, type Money } from '@/domain/money';
import { amountProblem, type EntryPart } from '@/domain/records/entryAmount';

export interface RefundedExpense {
  readonly date: LocalDate;
  readonly parts: readonly EntryPart[];
}

export interface Refund extends EntryPart {
  readonly date: LocalDate;
}

export interface RefundInput {
  readonly categoryId: string | null;
  readonly amount: Money;
  readonly date: LocalDate;
}

export type RefundProblem =
  | { readonly field: 'category'; readonly problem: 'missing' }
  | { readonly field: 'amount'; readonly problem: 'not_positive' }
  | { readonly field: 'amount'; readonly problem: 'more_than_left'; readonly maximum: Money }
  | { readonly field: 'date'; readonly problem: 'before_expense' | 'after_today' };

export type ExpenseChangeProblem =
  | {
      readonly field: 'amount';
      readonly categoryId: string;
      readonly cameBack: Money;
    }
  | { readonly field: 'date'; readonly latestDate: LocalDate };

export function refundLeft(
  expense: RefundedExpense,
  refunds: readonly Refund[],
): readonly EntryPart[] {
  return expense.parts.map(({ categoryId, amount }) => ({
    categoryId,
    amount: subtractMoney(amount, cameBackFor(categoryId, amount, refunds)),
  }));
}

export function canRefund(expense: RefundedExpense, refunds: readonly Refund[]): boolean {
  return refundLeft(expense, refunds).some(({ amount }) => amount.amount > 0);
}

export function refundProblems(
  expense: RefundedExpense,
  otherRefunds: readonly Refund[],
  refund: RefundInput,
  today: LocalDate,
): readonly RefundProblem[] {
  const problems: RefundProblem[] = [];
  const part = refundLeft(expense, otherRefunds).find(
    ({ categoryId }) => categoryId === refund.categoryId,
  );
  if (!part) problems.push({ field: 'category', problem: 'missing' });
  if (amountProblem(refund.amount) === 'not_positive') {
    problems.push({ field: 'amount', problem: 'not_positive' });
  } else if (part && compareMoney(refund.amount, part.amount) > 0) {
    problems.push({ field: 'amount', problem: 'more_than_left', maximum: part.amount });
  }
  if (refund.date < expense.date) problems.push({ field: 'date', problem: 'before_expense' });
  if (refund.date > today) problems.push({ field: 'date', problem: 'after_today' });
  return problems;
}

export function refundsAfterChange(
  before: RefundedExpense,
  after: RefundedExpense,
  refunds: readonly Refund[],
): readonly Refund[] {
  const [part, secondPart] = after.parts;
  if (before.parts.length !== 1 || !part || secondPart) return refunds;
  return refunds.map((refund) => ({ ...refund, categoryId: part.categoryId }));
}

export function expenseChangeProblems(
  before: RefundedExpense,
  after: RefundedExpense,
  refunds: readonly Refund[],
): readonly ExpenseChangeProblem[] {
  const problems: ExpenseChangeProblem[] = [];
  const kept = refundsAfterChange(before, after, refunds);
  for (const categoryId of new Set(kept.map((refund) => refund.categoryId))) {
    const part = after.parts.find((one) => one.categoryId === categoryId);
    const amounts = kept.filter((refund) => refund.categoryId === categoryId);
    const cameBack = sumMoney(
      amounts.map(({ amount }) => amount),
      amounts[0]!.amount.currency,
    );
    if (!part || compareMoney(cameBack, part.amount) > 0) {
      problems.push({ field: 'amount', categoryId, cameBack });
    }
  }
  const [firstDate] = kept.map(({ date }) => date).sort();
  if (firstDate && after.date > firstDate) {
    problems.push({ field: 'date', latestDate: firstDate });
  }
  return problems;
}

function cameBackFor(categoryId: string, { currency }: Money, refunds: readonly Refund[]): Money {
  return sumMoney(
    refunds.filter((refund) => refund.categoryId === categoryId).map(({ amount }) => amount),
    currency,
  );
}
