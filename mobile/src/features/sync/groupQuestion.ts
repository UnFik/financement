import { nameList } from '@/components/nameList';
import { phoneLabel } from '@/components/phoneLabel';
import type { BudgetQuestion, LimitAmount } from '@/data/sync/budgetQuestions';
import type { PhoneOfChange } from '@/data/sync/phoneOfItem';
import { partsOf } from '@/domain/localDate';
import { formatMoney } from '@/domain/money';
import { periodAt } from '@/domain/period';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import type { Questions } from '@/hooks/queries/useQuestions';
import { formatDateRange, t } from '@/i18n';
import type { BudgetPageView } from './budgetViews';
import { numberText } from './questionTexts';

type GroupQuestion = Extract<BudgetQuestion, { kind: 'group' }>;
type LimitsQuestion = Extract<BudgetQuestion, { kind: 'limit' | 'duplicate' | 'group' }>;

export const isAboutLimits = (question: BudgetQuestion): question is LimitsQuestion =>
  question.kind === 'limit' || question.kind === 'duplicate' || question.kind === 'group';

export const categoriesOf = (question: LimitsQuestion): readonly string[] =>
  question.kind === 'group'
    ? question.options[0]!.limits.map(({ categoryId }) => categoryId)
    : [question.categoryId];

function nameOf({ categories }: Questions, id: string): string {
  const category = categories.find((it) => it.id === id);
  return category ? nameOfCategory(category) : t('syncQuestions.unknown');
}

export function namesOf(ids: readonly string[], data: Questions): string[] {
  return ids.map((id) => nameOf(data, id)).sort((one, other) => one.localeCompare(other, 'id'));
}

const inNameOrder = (limits: readonly LimitAmount[], data: Questions) =>
  [...limits].sort((one, other) =>
    nameOf(data, one.categoryId).localeCompare(nameOf(data, other.categoryId), 'id'),
  );

const phoneKey = ({ isThisPhone, phoneName }: PhoneOfChange) =>
  isThisPhone ? 'this' : `other ${phoneName ?? ''}`;

const phonesOf = ({ options }: GroupQuestion) => [
  ...new Map(
    options.flatMap(({ limits }) => limits).map((limit) => [phoneKey(limit), limit]),
  ).values(),
];

export function groupRow(question: GroupQuestion, data: Questions) {
  return {
    question,
    title: nameList(namesOf(categoriesOf(question), data)),
    detail: t('syncBudgets.rowGroup', { count: question.options.length }),
  };
}

export function groupPage(
  question: GroupQuestion,
  data: Questions,
  timeText: (time: number) => string,
): BudgetPageView {
  const phones = phonesOf(question);
  const { start, end } = periodAt(question.periodStart, data.budget.history);
  const names = namesOf(categoriesOf(question), data);
  const shown = question.options.findIndex(({ id }) => id === question.shownId);
  return {
    header: t('syncBudgets.header'),
    title: t('syncQuestions.title'),
    text: t('syncBudgets.groupText', {
      names: nameList(names),
      period: formatDateRange(partsOf(start), partsOf(end)),
      difference:
        phones.length > 1
          ? t('syncBudgets.groupPhones', { phones: numberText(phones.length) })
          : t('syncBudgets.groupChoices', { count: question.options.length }),
      together: t(names.length > 2 ? 'syncBudgets.groupAll' : 'syncBudgets.groupTwo'),
    }),
    info: t('syncBudgets.groupInfo', { number: shown + 1 }),
    options: question.options.map(({ id, limits }, index) => ({
      id,
      title: t('syncBudgets.option', { number: index + 1 }),
      state: t(id === question.shownId ? 'syncQuestions.inUse' : 'syncQuestions.notInUse'),
      lines: inNameOrder(limits, data).map((limit) => {
        const phone = phoneLabel(phones, limit);
        return {
          label: nameOf(data, limit.categoryId),
          value: formatMoney(limit.amount),
          detail:
            limit.time === null
              ? phone
              : t('syncQuestions.phoneAndTime', { phone, time: timeText(limit.time) }),
        };
      }),
    })),
    firstRadio: question.shownId,
    choices: (selectedId) =>
      question.options.flatMap(({ id }, index) =>
        id === selectedId
          ? [
              {
                label: t('syncBudgets.useOption', { number: index + 1 }),
                action: { type: 'answer' as const, optionId: id },
              },
            ]
          : [],
      ),
  };
}
