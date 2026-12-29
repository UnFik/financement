import type { ExpenseRefund } from '@/data/records/refunds';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, sumMoney, type Money } from '@/domain/money';
import type { EntryForm } from '@/domain/records/entryForm';
import { expenseChangeProblems, type RefundedExpense } from '@/domain/refunds/refundRules';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { formatDay, t } from '@/i18n';

export interface KeptPart {
  readonly categoryId: string;
  readonly name: string;
  readonly amount: Money;
}

export function keptParts(refunds: readonly ExpenseRefund[]): KeptPart[] {
  const categories = new Map(refunds.map(({ category }) => [category.id, category]));
  return [...categories.values()].map((category) => {
    const amounts = refunds.filter((refund) => refund.category.id === category.id);
    return {
      categoryId: category.id,
      name: nameOfCategory(category),
      amount: sumMoney(
        amounts.map(({ amount }) => amount),
        amounts[0]!.amount.currency,
      ),
    };
  });
}

function expenseOf({ date, parts, categoryId, amount }: EntryForm): RefundedExpense {
  return {
    date,
    parts: parts.length > 0 ? parts : [{ categoryId: categoryId ?? '', amount }],
  };
}

export function refundBlocks(
  start: EntryForm,
  form: EntryForm,
  refunds: readonly ExpenseRefund[],
  today: LocalDate,
) {
  const before = expenseOf(start);
  const after = expenseOf(form);
  const blocks: { amount?: string; category?: string; date?: string } = {};
  if (refunds.length === 0 || JSON.stringify(before) === JSON.stringify(after)) return blocks;
  const kept = keptParts(refunds);
  const listed = refunds.map(({ category, amount, date }) => ({
    categoryId: category.id,
    amount,
    date,
  }));
  for (const problem of expenseChangeProblems(before, after, listed)) {
    if (problem.field === 'date') {
      const date = formatDay(partsOf(problem.latestDate), partsOf(today), 'dayMonth');
      blocks.date = t('recordHistory.refundDateKept', { date });
      continue;
    }
    const amount = formatMoney(problem.cameBack);
    const name = kept.find((part) => part.categoryId === problem.categoryId)?.name ?? '';
    const hasPart = after.parts.some(({ categoryId }) => categoryId === problem.categoryId);
    if (!hasPart) blocks.category = t('recordHistory.refundPartRemoved', { name, amount });
    else if (form.parts.length > 0) {
      blocks.category = t('recordHistory.refundPartKept', { name, amount });
    } else blocks.amount = t('recordHistory.refundKept', { amount });
  }
  return blocks;
}
