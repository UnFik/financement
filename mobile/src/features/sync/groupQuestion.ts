import type { BudgetQuestion } from '@/data/sync/budgetQuestions';
import { formatMoney } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import type { Questions } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import type { BudgetPageView } from './budgetViews';

type GroupQuestion = Extract<BudgetQuestion, { kind: 'group' }>;
type LimitsQuestion = Extract<BudgetQuestion, { kind: 'limit' | 'duplicate' | 'group' }>;

export const isAboutLimits = (question: BudgetQuestion): question is LimitsQuestion =>
  question.kind === 'limit' || question.kind === 'duplicate' || question.kind === 'group';

export const categoryOf = (question: LimitsQuestion): string =>
  question.kind === 'group' ? question.options[0]!.limits[0]!.categoryId : question.categoryId;

function nameOf({ categories }: Questions, id: string): string {
  const category = categories.find((it) => it.id === id);
  return category ? nameOfCategory(category) : t('syncQuestions.unknown');
}

const namesOf = ({ options }: GroupQuestion, data: Questions) =>
  options[0]!.limits.map(({ categoryId }) => nameOf(data, categoryId)).join(', ');

export function groupRow(question: GroupQuestion, data: Questions) {
  return {
    question,
    title: namesOf(question, data),
    detail: t('syncBudgets.rowLimit', { count: question.options.length }),
  };
}

export function groupPage(question: GroupQuestion, data: Questions): BudgetPageView {
  const cards = question.options.map(({ id, limits }) => {
    const lines = limits.map(({ categoryId, amount }) => ({
      label: nameOf(data, categoryId),
      value: formatMoney(amount),
    }));
    const isUsed = id === question.shownId;
    return {
      id,
      title: t('syncBudgets.limit'),
      state: t(isUsed ? 'syncQuestions.inUse' : 'syncQuestions.notInUse'),
      detail: '',
      lines,
      isUsed,
    };
  });
  return {
    header: t('syncBudgets.header'),
    title: t('syncQuestions.title'),
    text: namesOf(question, data),
    info: t('syncBudgets.moveInfo'),
    cards,
    choices: () =>
      cards.map(({ id, lines }) => ({
        label: t('syncQuestions.keep', {
          value: lines.map(({ label, value }) => `${label} ${value}`).join(', '),
        }),
        action: { type: 'answer', optionId: id },
      })),
  };
}
