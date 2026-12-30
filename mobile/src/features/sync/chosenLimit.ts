import type { BudgetQuestion } from '@/data/sync/budgetQuestions';
import type { Questions } from '@/hooks/queries/useQuestions';
import { categoriesOf, isAboutLimits } from './groupQuestion';

export function chosenLimit(question: BudgetQuestion, data: Questions, optionId: string) {
  if (isAboutLimits(question)) {
    const isGone =
      question.kind !== 'group' &&
      question.options.some(({ id, isDeleted }) => id === optionId && isDeleted);
    return {
      period: question.periodStart,
      chosen: categoriesOf(question).join(','),
      ...(isGone ? { gone: '1' } : {}),
    };
  }
  if (question.kind !== 'move') return null;
  const period = data.budget.moves.get(question.id)?.period.start;
  const kept = question.options.flatMap((option) => ('limits' in option ? option.limits : []));
  const selected = question.options.find(({ id }) => id === optionId);
  const source = selected && 'moveId' in selected ? selected.sourceCategoryId : undefined;
  const chosen = kept[0]?.categoryId ?? source;
  return period && chosen ? { period, chosen } : null;
}
