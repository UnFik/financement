import { categoryChoice } from '@/components/CategoryPanel';
import { phoneLabel as phoneText, thisPhoneFirst } from '@/components/phoneLabel';
import type { IconName } from '@/components/Icon';
import { nameList } from '@/components/nameList';
import type { IconTone } from '@/components/IconTile';
import type {
  BudgetQuestion,
  MoveOption,
  QuestionMoveOption,
  UsedMovesOption,
  VersionOption,
} from '@/data/sync/budgetQuestions';
import type { PhoneOfChange } from '@/data/sync/phoneOfItem';
import type { QuestionRefund } from '@/data/sync/refundQuestions';
import type { CategoryLabel } from '@/data/types';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { compareMoney, formatMoney, sumMoney, zeroMoney, type Money } from '@/domain/money';
import { periodAfter, periodAt, previewStartDay, type Period } from '@/domain/period';
import type { MovePreview } from '@/hooks/queries/budgetQuestionData';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import type { Questions } from '@/hooks/queries/useQuestions';
import { formatDateRange, formatDay, t } from '@/i18n';
import { groupPage, groupRow } from './groupQuestion';
import { numberText } from './questionTexts';
import type { Look } from './questionVersions';
import type { PhoneView } from './VersionPhones';

type QuestionOf<Kind> = Extract<BudgetQuestion, { kind: Kind }>;

export interface BudgetRow {
  readonly question: BudgetQuestion;
  readonly title: string;
  readonly detail: string;
  readonly look: Look;
}

export type BudgetAction =
  | { readonly type: 'answer'; readonly optionId: string }
  | { readonly type: 'editRefund'; readonly refundId: string }
  | { readonly type: 'deleteRefund'; readonly refundId: string }
  | { readonly type: 'editExpense' };

export interface BudgetChoice {
  readonly label: string;
  readonly variant?: 'second' | 'text';
  readonly action: BudgetAction;
}

export interface BudgetCardView {
  readonly id: string;
  readonly title: string;
  readonly state: string;
  readonly detail: string;
  readonly lines: readonly { readonly label: string; readonly value: string }[];
  readonly isUsed: boolean;
}

export interface BudgetRadio {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  readonly look: Look;
}

export interface GroupOptionView {
  readonly id: string;
  readonly title: string;
  readonly state: string;
  readonly lines: readonly {
    readonly label: string;
    readonly value: string;
    readonly detail: string;
  }[];
}

export interface BudgetRecordRow {
  readonly key: string;
  readonly title: string;
  readonly detail?: string;
  readonly mark?: string;
  readonly amount: string;
  readonly look: Look;
}

export interface BudgetPageView {
  readonly header: string;
  readonly title: string;
  readonly text: string;
  readonly info: string;
  readonly phones?: readonly PhoneView[];
  readonly radios?: readonly BudgetRadio[];
  readonly options?: readonly GroupOptionView[];
  readonly blocks?: readonly {
    readonly id: string;
    readonly label: string;
    readonly value: string;
  }[];
  readonly firstRadio?: string;
  readonly cards?: readonly BudgetCardView[];
  readonly rows?: readonly BudgetRecordRow[];
  readonly choices: (selectedId?: string) => readonly BudgetChoice[];
}

const moveLook: Look = { icon: 'wallet', tone: 'lilac' };
const startLook: Look = { icon: 'calendar', tone: 'lilac' };
const refundLook: Look = { icon: 'back', tone: 'mint' };
const phoneLook = (isDeleted: boolean): Look => ({
  icon: isDeleted ? 'delete' : 'phone',
  tone: isDeleted ? 'rose' : 'lilac',
});

function categoryOf({ categories }: Questions, id: string) {
  return categories.find((category) => category.id === id);
}

function categoryName(data: Questions, id: string): string {
  const category = categoryOf(data, id);
  return category ? nameOfCategory(category) : t('syncQuestions.unknown');
}

const lookOfIcon = (icon: string): Look => {
  const choice = categoryChoice({ id: '', name: '', icon });
  return {
    icon: choice.icon ?? ('category' as IconName),
    tone: choice.tone ?? ('lilac' as IconTone),
  };
};

const categoryLook = (data: Questions, id: string): Look =>
  lookOfIcon(categoryOf(data, id)?.icon ?? 'other');

const expenseLook = (category: CategoryLabel | null): Look =>
  category ? lookOfIcon(category.icon) : { icon: 'split', tone: 'orange' };

export type TimeText = (time: number) => string;

export type DateOfTime = (time: number) => LocalDate;

const phoneAndTime = (phone: string, time: number | null, timeText: TimeText) =>
  time === null ? phone : `${phone}, ${timeText(time)}`;

const rangeText = ({ start, end }: Period) => formatDateRange(partsOf(start), partsOf(end));

const dayText = (date: LocalDate, today: LocalDate) =>
  formatDay(partsOf(date), partsOf(today), 'dayMonth');

const total = (amounts: readonly Money[]) => sumMoney(amounts, zeroMoney.currency);

const listOf = (values: readonly number[]) => {
  const head = values.slice(0, -1).join(values.length > 2 ? ', ' : '');
  const joint = values.length > 2 ? t('syncBudgets.orLast') : t('syncBudgets.or');
  return `${head}${joint}${values.at(-1)}`;
};

const isMove = (option: QuestionMoveOption): option is MoveOption => 'moveId' in option;

function refundRowDetail(options: QuestionOf<'refund'>['options']) {
  if (options.some(({ isDeleted }) => isDeleted)) return t('syncBudgets.rowRefundDeleted');
  const amounts = new Set(options.map(({ amount }) => amount.amount));
  const isAmountChoice = amounts.size === options.length;
  return t(isAmountChoice ? 'syncBudgets.rowRefundAmounts' : 'syncBudgets.rowRefund', {
    count: options.length,
  });
}

export function budgetRow(question: BudgetQuestion, data: Questions): BudgetRow {
  switch (question.kind) {
    case 'limit':
    case 'duplicate':
      return {
        question,
        title: categoryName(data, question.categoryId),
        detail: question.options.some(({ isDeleted }) => isDeleted)
          ? t('syncBudgets.rowLimitDeleted')
          : t('syncBudgets.rowLimit', { count: question.options.length }),
        look: categoryLook(data, question.categoryId),
      };
    case 'move': {
      const moves = question.options.filter(isMove);
      const name = categoryName(data, moves[0]?.targetCategoryId ?? '');
      const sources = new Set(moves.map(({ sourceCategoryId }) => sourceCategoryId));
      return {
        question,
        title: t('syncBudgets.move'),
        detail: t(sources.size > 1 ? 'syncBudgets.rowSources' : 'syncBudgets.rowChoices', {
          name,
          count: sources.size > 1 ? sources.size : question.options.length,
        }),
        look: moveLook,
      };
    }
    case 'group':
      return { ...groupRow(question, data), look: moveLook };
    case 'start_day':
      return {
        question,
        title: t('settings.startDay'),
        detail: t('syncBudgets.rowStartDay', {
          days: listOf(question.options.map(({ startDay }) => startDay).sort((a, b) => a - b)),
        }),
        look: startLook,
      };
    case 'refund': {
      const name = data.budget.expenseNames.get(question.expenseId);
      return {
        question,
        title: name || t('recordHistory.refundRow'),
        detail: refundRowDetail(question.options),
        look: refundLook,
      };
    }
    case 'refunds':
      return {
        question,
        title: question.name,
        detail: t('syncBudgets.rowTooMuch'),
        look: refundLook,
      };
    case 'refunded_deletion':
      return {
        question,
        title: question.name,
        detail: t('syncBudgets.rowExpenseDeleted'),
        look: refundLook,
      };
  }
}

function limitPage(
  question: QuestionOf<'limit' | 'duplicate'>,
  data: Questions,
  isList: boolean,
  timeText: TimeText,
): BudgetPageView {
  const { categoryId, periodStart, shownId } = question;
  const options = thisPhoneFirst(question.options);
  const isAdded = question.kind === 'limit' && question.isAdded;
  const previous =
    question.kind === 'limit' && question.previousAmount
      ? formatMoney(question.previousAmount)
      : null;
  const timeKind = question.kind === 'duplicate' ? 'plain' : isAdded ? 'added' : 'changed';
  const name = categoryName(data, categoryId);
  const isDeletion = options.some(({ isDeleted }) => isDeleted);
  const phone = (option: VersionOption) => phoneText(options, option);
  const amount = (option: VersionOption) => formatMoney(option.amount);
  const kept = options.filter(({ isDeleted }) => !isDeleted);
  const shown = options.find(({ id }) => id === shownId) ?? kept[0];
  const phones = numberText(options.length);
  const period = rangeText(periodAt(periodStart, data.budget.history));
  const choiceOf = (option: VersionOption): BudgetChoice => {
    const action = { type: 'answer', optionId: option.id } as const;
    if (option.isDeleted) {
      return { label: t('syncBudgets.deleteLimit'), variant: 'second', action };
    }
    const values = { value: amount(option), phone: phone(option) };
    if (isDeletion) return { label: t('syncQuestions.keep', values), action };
    return {
      label: t(isList ? 'syncQuestions.use' : 'syncQuestions.useFrom', values),
      action,
    };
  };
  const stateOf = (option: VersionOption) => {
    if (isDeletion) return t(option.isDeleted ? 'syncQuestions.notInUse' : 'syncQuestions.exists');
    return t(option.id === shownId ? 'syncQuestions.inUse' : 'syncQuestions.notInUse');
  };
  const textOf = () => {
    const values = { name, period, phones };
    if (question.kind === 'duplicate' || isAdded) return t('syncBudgets.addedText', values);
    if (!previous) return t('syncBudgets.changedText', values);
    return t('syncBudgets.changedFromText', { ...values, value: previous });
  };
  const changed = kept[0];
  const deleted = options.find(({ isDeleted }) => isDeleted);
  return {
    header: t(isDeletion ? 'syncBudgets.headerDeleted' : 'syncBudgets.header'),
    title: t(isDeletion ? 'syncBudgets.keepTitle' : 'syncQuestions.title'),
    text:
      isDeletion && changed && deleted
        ? t('syncBudgets.deletedText', {
            name: previous ? `${name} ${previous}` : name,
            changed: phone(changed),
            deleted: phone(deleted),
          })
        : textOf(),
    info: isDeletion
      ? t('syncBudgets.keepInfo', { value: changed ? amount(changed) : '' })
      : t('syncQuestions.usedByAll', { value: shown ? amount(shown) : '' }),
    phones: isList
      ? undefined
      : options.map((option) => ({
          id: option.id,
          phone: phone(option),
          caption: t('syncBudgets.limit'),
          value: option.isDeleted ? t('syncQuestions.deleted') : amount(option),
          others: [],
          time: option.time,
          timeKind,
          isDeleted: option.isDeleted,
          state: stateOf(option),
          isInUse: isDeletion ? option.isDeleted : option.id === shownId,
          look: option.isDeleted
            ? ({ icon: 'delete', tone: 'grey' } as const)
            : categoryLook(data, categoryId),
        })),
    radios: isList
      ? options.map((option) => ({
          id: option.id,
          title: option.isDeleted ? t('syncBudgets.deleteLimit') : amount(option),
          detail: [
            phoneAndTime(phone(option), option.time, timeText),
            option.id === shownId && t('syncQuestions.inUse'),
          ]
            .filter(Boolean)
            .join('. '),
          look: phoneLook(option.isDeleted),
        }))
      : undefined,
    choices: (selectedId) =>
      isList
        ? options.filter(({ id }) => id === selectedId).map(choiceOf)
        : [...options]
            .sort((first, second) => Number(first.isDeleted) - Number(second.isDeleted))
            .map(choiceOf),
  };
}

function movePage(
  question: QuestionOf<'move'>,
  data: Questions,
  timeText: TimeText,
): BudgetPageView {
  const preview = data.budget.moves.get(question.id) as MovePreview;
  const moves = question.options.filter(isMove);
  const isSources = !question.options.some((option) => 'limits' in option);
  const [first] = moves;
  const target = categoryName(data, first?.targetCategoryId ?? '');
  const originsOf = (
    option: QuestionMoveOption,
  ): readonly (PhoneOfChange & { time: number | null })[] => {
    if (isMove(option)) return [option];
    if ('writtenId' in option) return option.moves;
    return [option.limits[0] ?? { phoneName: null, isThisPhone: false, time: null }];
  };
  const optionPhones = question.options.flatMap(originsOf);
  const listed = isSources
    ? [...thisPhoneFirst(moves), ...question.options.filter((option) => !isMove(option))]
    : question.options;
  const orderOf = (id: string) => {
    if (id === first?.targetCategoryId) return -1;
    return data.categories.findIndex((category) => category.id === id);
  };
  const used = preview.options.filter(({ isUsed }) => isUsed);
  const counted = isSources ? used.find(({ id }) => id !== `move:${question.id}`) : undefined;
  const usedId = (counted ?? used[0])?.id;
  const sourceNames = (option: MoveOption, phone: string) => {
    const name = categoryName(data, option.sourceCategoryId);
    const twins = moves.filter(
      (move) => move !== option && move.sourceCategoryId === option.sourceCategoryId,
    );
    const title = t('syncBudgets.fromSource', { name });
    if (twins.length === 0) return { title, button: t('syncBudgets.useSource', { name }) };
    if (twins.some(({ amount }) => compareMoney(amount, option.amount) === 0)) {
      return { title, button: t('syncBudgets.useSourceOf', { name, phone }) };
    }
    const value = formatMoney(option.amount);
    return {
      title: t('syncBudgets.fromSourceAmount', { name, value }),
      button: t('syncBudgets.useSourceAmount', { name, value }),
    };
  };
  const movedText = ({ amount, sourceCategoryId }: MoveOption) =>
    t('syncBudgets.movedFrom', {
      value: formatMoney(amount),
      name: categoryName(data, sourceCategoryId),
    });
  const usedSourceNames = (option: UsedMovesOption) => {
    const name = nameList(
      option.moves.map(({ sourceCategoryId, amount }) => {
        const source = categoryName(data, sourceCategoryId);
        const isTwin = moves.filter((move) => move.sourceCategoryId === sourceCategoryId);
        return isTwin.length > 1 ? `${source} ${formatMoney(amount)}` : source;
      }),
    );
    return {
      title: t('syncBudgets.fromSource', { name }),
      button: t('syncBudgets.useSource', { name }),
    };
  };
  const changeText = (option: QuestionMoveOption) => {
    if (isMove(option)) return movedText(option);
    if ('writtenId' in option) return option.moves.map(movedText).join(', ');
    return option.limits
      .map(({ categoryId, amount, isDeleted }) =>
        isDeleted
          ? t('syncBudgets.limitGone', { name: categoryName(data, categoryId) })
          : t('syncBudgets.limitBecomes', {
              name: categoryName(data, categoryId),
              value: formatMoney(amount),
            }),
      )
      .join(', ');
  };
  const titlesOf = (option: QuestionMoveOption, phone: string) => {
    if (isSources && isMove(option)) return sourceNames(option, phone);
    if (isSources && 'writtenId' in option) return usedSourceNames(option);
    const isLimits = 'limits' in option;
    return {
      title: t(isLimits ? 'syncBudgets.changeLimit' : 'syncBudgets.move'),
      button: t(isLimits ? 'syncBudgets.useChange' : 'syncBudgets.useMove'),
    };
  };
  const views = listed.map((option) => {
    const lines = preview.options.find(({ id }) => id === option.id);
    const phone = nameList([
      ...new Set(
        originsOf(option).map((origin) =>
          phoneAndTime(phoneText(optionPhones, origin), origin.time, timeText),
        ),
      ),
    ]);
    const { title, button } = titlesOf(option, phone);
    const isUsed = option.id === usedId;
    return {
      button,
      card: {
        id: option.id,
        title,
        state: t(isUsed ? 'syncQuestions.inUse' : 'syncQuestions.notInUse'),
        detail: isSources ? phone : `${phone}. ${changeText(option)}`,
        lines: [...(lines?.lines ?? [])]
          .sort((one, other) => orderOf(one.categoryId) - orderOf(other.categoryId))
          .map(({ categoryId, amount }) => ({
            label: categoryName(data, categoryId),
            value: amount ? formatMoney(amount) : t('syncQuestions.deleted'),
          })),
        isUsed,
      },
    };
  });
  const kept = question.options.flatMap((option) => ('limits' in option ? option.limits : []));
  return {
    header: t(isSources ? 'syncBudgets.headerSource' : 'syncBudgets.header'),
    title: t(isSources ? 'syncBudgets.sourceTitle' : 'syncQuestions.title'),
    text: isSources
      ? t('syncBudgets.sourceText', {
          value: formatMoney(first?.amount ?? zeroMoney),
          name: target,
          phones: numberText(question.phoneCount),
        })
      : t('syncBudgets.moveText', {
          name: categoryName(data, kept[0]?.categoryId ?? ''),
          phones: atStart(numberText(question.phoneCount)),
        }),
    info: isSources
      ? t('syncBudgets.sourceInfo', { value: formatMoney(preview.total) })
      : t('syncBudgets.moveInfo'),
    cards: views.map(({ card }) => card),
    choices: () =>
      views.map(({ button, card }) => ({
        label: button,
        action: { type: 'answer', optionId: card.id },
      })),
  };
}

const atStart = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function startDayPage(
  question: QuestionOf<'start_day'>,
  data: Questions,
  timeText: TimeText,
  dateOf: DateOfTime,
): BudgetPageView {
  const { shownId } = question;
  const options = thisPhoneFirst(question.options);
  const { history, today } = data.budget;
  const changedOn = ({ time }: (typeof options)[number]) => (time === null ? today : dateOf(time));
  const [firstChange = today] = options.map(changedOn).sort();
  const before = history.filter(({ from }) => from <= firstChange);
  const periodsOf = (option: (typeof options)[number]) => {
    const date = changedOn(option);
    const base = option.historyBefore ?? before;
    const preview = previewStartDay(base, option.startDay, date);
    if (preview) return preview;
    const transition = periodAt(date, base);
    return { transition, next: periodAfter(transition, base) };
  };
  const shown = options.find(({ id }) => id === shownId);
  return {
    header: t('settings.startDay'),
    title: t('syncBudgets.startTitle'),
    text: t('syncBudgets.startText', { phones: numberText(options.length) }),
    info: t('syncBudgets.startInfo', { day: shown?.startDay ?? 1 }),
    cards: options.map((option) => {
      const { transition, next } = periodsOf(option);
      return {
        id: option.id,
        title: t('settings.startDayValue', { day: option.startDay }),
        state: t(option.id === shownId ? 'syncQuestions.inUse' : 'syncQuestions.notInUse'),
        detail: phoneAndTime(phoneText(options, option), option.time, timeText),
        lines: [
          { label: t('syncBudgets.transition'), value: rangeText(transition) },
          { label: t('syncBudgets.next'), value: rangeText(next) },
        ],
        isUsed: option.id === shownId,
      };
    }),
    choices: () =>
      options.map((option) => ({
        label: t('syncBudgets.useStartDay', { day: option.startDay }),
        action: { type: 'answer', optionId: option.id },
      })),
  };
}

function refundPage(
  question: QuestionOf<'refund'>,
  data: Questions,
  isLarge: boolean,
  timeText: TimeText,
): BudgetPageView {
  const { shownId, previousAmount } = question;
  const options = thisPhoneFirst(question.options);
  const isList = options.length > 2;
  const isDeletion = options.some(({ isDeleted }) => isDeleted);
  const amount = (value: Money) => formatMoney(value);
  const kept = options.find(({ isDeleted }) => !isDeleted);
  const deleted = options.find(({ isDeleted }) => isDeleted);
  const shown = options.find(({ id }) => id === shownId) ?? kept;
  const name = data.budget.expenseNames.get(question.expenseId) || t('syncBudgets.refundUnnamed');
  const dates = new Set(options.filter(({ isDeleted }) => !isDeleted).map(({ date }) => date));
  const phone = (option: (typeof options)[number]) => phoneText(options, option);
  const dayOf = (option: (typeof options)[number]) => dayText(option.date, data.budget.today);
  const extraDay = (option: (typeof options)[number]) =>
    !option.isDeleted && dates.size > 1 ? dayOf(option) : null;
  const stateOf = (option: (typeof options)[number]) => {
    if (isDeletion) return t(option.isDeleted ? 'syncQuestions.notInUse' : 'syncQuestions.exists');
    return t(option.id === shownId ? 'syncQuestions.inUse' : 'syncQuestions.notInUse');
  };
  const valueOf = (option: (typeof options)[number]) =>
    option.isDeleted ? t('syncQuestions.deleted') : amount(option.amount);
  const choiceOf = (option: (typeof options)[number]): BudgetChoice => {
    const action = { type: 'answer', optionId: option.id } as const;
    if (option.isDeleted) return { label: t('syncQuestions.deleteAll'), variant: 'second', action };
    const values = { value: amount(option.amount), phone: phone(option) };
    if (isDeletion) return { label: t('syncQuestions.keep', values), action };
    return {
      label: t(isList ? 'syncQuestions.use' : 'syncQuestions.useFrom', values),
      action,
    };
  };
  const textOf = () => {
    const phones = numberText(options.length);
    const before = previousAmount && amount(previousAmount);
    if (isDeletion && kept && deleted) {
      const values = { name, changed: phone(kept), deleted: phone(deleted) };
      return before
        ? t('syncBudgets.refundDeletedFromText', { ...values, value: before })
        : t('syncBudgets.refundDeletedText', values);
    }
    const [day] = dates;
    const subject =
      dates.size === 1 && kept
        ? t('syncBudgets.refundSubject', { name, date: dayText(day!, data.budget.today) })
        : name;
    return before
      ? t('syncBudgets.refundFromText', { subject, value: before, phones })
      : t('syncBudgets.refundText', { subject, phones });
  };
  const info = () => {
    if (isDeletion) {
      return t('syncBudgets.keepRefundInfo', { value: kept ? amount(kept.amount) : '' });
    }
    return t('syncBudgets.refundInUse', { value: shown ? amount(shown.amount) : '' });
  };
  const hasPhones = !isList && !isLarge;
  return {
    header: t(isDeletion ? 'syncBudgets.headerRefundDeleted' : 'syncBudgets.headerRefund'),
    title: t(isDeletion ? 'syncBudgets.keepRefundTitle' : 'syncQuestions.title'),
    text: textOf(),
    info: info(),
    phones: hasPhones
      ? options.map((option) => ({
          id: option.id,
          phone: phone(option),
          caption: t('recordHistory.refundRow'),
          value: valueOf(option),
          others: [extraDay(option)].filter((it) => it !== null),
          time: option.time,
          isDeleted: option.isDeleted,
          state: stateOf(option),
          isInUse: isDeletion ? option.isDeleted : option.id === shownId,
          look: option.isDeleted ? ({ icon: 'delete', tone: 'grey' } as const) : refundLook,
        }))
      : undefined,
    blocks:
      !isList && isLarge
        ? options.map((option) => {
            const time = option.time === null ? null : timeText(option.time);
            const values = { phone: phone(option), time: time ?? '' };
            return {
              id: option.id,
              label:
                time === null
                  ? phone(option)
                  : option.isDeleted
                    ? t('syncQuestions.phoneAndTime', values)
                    : t('syncBudgets.phoneChangedAt', values),
              value: [valueOf(option), extraDay(option), stateOf(option).toLowerCase()]
                .filter(Boolean)
                .join(', '),
            };
          })
        : undefined,
    radios: isList
      ? options.map((option) => ({
          id: option.id,
          title: option.isDeleted ? t('syncQuestions.deleteAll') : amount(option.amount),
          detail: [
            phoneAndTime(phone(option), option.time, timeText),
            !option.isDeleted && dayOf(option),
            option.id === shownId && t('syncQuestions.inUse'),
          ]
            .filter(Boolean)
            .join('. '),
          look: phoneLook(option.isDeleted),
        }))
      : undefined,
    choices: (selectedId) =>
      isList
        ? options.filter(({ id }) => id === selectedId).map(choiceOf)
        : [...options]
            .sort((first, second) => Number(first.isDeleted) - Number(second.isDeleted))
            .map(choiceOf),
  };
}

function refundRecordRow(refund: QuestionRefund, data: Questions, mark?: string): BudgetRecordRow {
  return {
    key: refund.id,
    title: t('recordHistory.refundRow'),
    detail: dayText(refund.date, data.budget.today),
    mark,
    amount: formatMoney(refund.amount, 'always'),
    look: refundLook,
  };
}

function expenseRow(
  question: QuestionOf<'refunds' | 'refunded_deletion'>,
  note: { readonly mark?: string; readonly detail?: string },
): BudgetRecordRow {
  return {
    key: question.expenseId,
    title: question.name,
    ...note,
    amount: formatMoney({ ...question.amount, amount: -question.amount.amount }),
    look: expenseLook(question.category),
  };
}

const distinctPhones = (phones: readonly PhoneOfChange[]) => [
  ...new Map(phones.map((phone) => [`${phone.isThisPhone} ${phone.phoneName}`, phone])).values(),
];

function oneRefundPage(
  question: QuestionOf<'refunds'>,
  refund: QuestionRefund,
  data: Questions,
): BudgetPageView {
  const { id: refundId } = refund;
  const { changedBy, previousAmount } = question;
  const phones = distinctPhones(changedBy ? [changedBy, refund] : [refund]);
  const changed = changedBy && phoneText(phones, changedBy);
  return {
    header: t('syncBudgets.headerRefund'),
    title: t('syncBudgets.tooMuchTitle'),
    text:
      changed && previousAmount
        ? t('syncBudgets.smallerChangedText', {
            name: question.name,
            before: formatMoney(previousAmount),
            amount: formatMoney(question.amount),
            changed,
            recorded: phoneText(phones, refund),
            value: formatMoney(refund.amount),
          })
        : t('syncBudgets.smallerText', {
            name: question.name,
            amount: formatMoney(question.amount),
            value: formatMoney(refund.amount),
          }),
    info: t('syncBudgets.smallerInfo', { value: formatMoney(refund.amount) }),
    rows: [
      expenseRow(
        question,
        changed ? { detail: t('syncBudgets.changedOn', { phone: changed }) } : {},
      ),
      refundRecordRow(refund, data, t('syncBudgets.notCounted')),
    ],
    choices: () => [
      { label: t('syncBudgets.changeRefund'), action: { type: 'editRefund', refundId } },
      {
        label: t('syncBudgets.changeExpense'),
        variant: 'second',
        action: { type: 'editExpense' },
      },
      {
        label: t('syncBudgets.deleteRefund'),
        variant: 'text',
        action: { type: 'deleteRefund', refundId },
      },
    ],
  };
}

function tooMuchPage(
  question: QuestionOf<'refunds'>,
  data: Questions,
  timeText: TimeText,
): BudgetPageView {
  const { name, amount } = question;
  const refunds = thisPhoneFirst(question.refunds);
  const [only, ...rest] = refunds;
  if (only && rest.length === 0) return oneRefundPage(question, only, data);
  const counted = total(refunds.filter(({ isCounted }) => isCounted).map((it) => it.amount));
  const phones = new Set(refunds.map((refund) => phoneText(refunds, refund))).size;
  const values = {
    name,
    amount: formatMoney(amount),
    total: formatMoney(total(refunds.map((refund) => refund.amount))),
  };
  return {
    header: t('syncBudgets.headerRefund'),
    title: t('syncBudgets.tooMuchTitle'),
    text:
      phones > 1
        ? t('syncBudgets.tooMuchText', { ...values, phones: atStart(numberText(phones)) })
        : t('syncBudgets.tooMuchOneText', values),
    info: t('syncBudgets.tooMuchInfo', { value: formatMoney(counted) }),
    radios: refunds.map((refund) => ({
      id: refund.id,
      title: formatMoney(refund.amount),
      detail: [
        phoneAndTime(phoneText(refunds, refund), refund.time, timeText),
        t(refund.isCounted ? 'syncBudgets.counted' : 'syncBudgets.notCounted'),
      ].join('. '),
      look: phoneLook(false),
    })),
    firstRadio: refunds.find(({ isCounted }) => !isCounted)?.id,
    choices: (selectedId) =>
      refunds
        .filter(({ id }) => id === selectedId)
        .flatMap(({ id, amount: value }): BudgetChoice[] => [
          {
            label: t('syncBudgets.changeAmount', { value: formatMoney(value) }),
            action: { type: 'editRefund', refundId: id },
          },
          {
            label: t('syncBudgets.deleteAmount', { value: formatMoney(value) }),
            variant: 'second',
            action: { type: 'deleteRefund', refundId: id },
          },
        ]),
  };
}

function expenseDeletedPage(
  question: QuestionOf<'refunded_deletion'>,
  data: Questions,
): BudgetPageView {
  const { name, options, deletedBy } = question;
  const refunds = thisPhoneFirst(question.refunds);
  const value = formatMoney(total(refunds.map((refund) => refund.amount)));
  const isFromHere = refunds.every(({ isThisPhone }) => isThisPhone);
  const phones = distinctPhones(deletedBy ? [deletedBy, ...refunds] : refunds);
  const deleted = deletedBy && phoneText(phones, deletedBy);
  const textOf = () => {
    if (deletedBy?.isThisPhone) return t('syncBudgets.expenseKeptText', { name, value });
    if (deleted && isFromHere) {
      return t('syncBudgets.expenseDeletedText', { name, value, phone: deleted });
    }
    return t('syncBudgets.expenseUnknownText', { name, value });
  };
  return {
    header: t('syncBudgets.headerExpenseDeleted'),
    title: t('syncBudgets.keepBothTitle'),
    text: textOf(),
    info: t('syncBudgets.keepBothInfo'),
    rows: [
      expenseRow(question, {
        mark: deleted
          ? t('syncQuestions.deletedOn', { phone: deleted })
          : t('syncQuestions.deleted'),
      }),
      ...refunds.map((refund) =>
        refundRecordRow(
          refund,
          data,
          t('syncBudgets.recordedOn', { phone: phoneText(phones, refund) }),
        ),
      ),
    ],
    choices: () =>
      options.map(({ id }) =>
        id.startsWith('keep:')
          ? { label: t('syncBudgets.keepBoth'), action: { type: 'answer', optionId: id } }
          : {
              label: t('syncBudgets.deleteBoth'),
              variant: 'second',
              action: { type: 'answer', optionId: id },
            },
      ),
  };
}

export function budgetPage(
  question: BudgetQuestion,
  data: Questions,
  isLargeText: boolean,
  timeText: TimeText,
  dateOf: DateOfTime,
): BudgetPageView {
  switch (question.kind) {
    case 'limit':
    case 'duplicate':
      return limitPage(question, data, isLargeText || question.options.length > 2, timeText);
    case 'move':
      return movePage(question, data, timeText);
    case 'group':
      return groupPage(question, data, timeText);
    case 'start_day':
      return startDayPage(question, data, timeText, dateOf);
    case 'refund':
      return refundPage(question, data, isLargeText, timeText);
    case 'refunds':
      return tooMuchPage(question, data, timeText);
    case 'refunded_deletion':
      return expenseDeletedPage(question, data);
  }
}
