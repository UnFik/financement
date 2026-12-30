import { useState } from 'react';
import { View } from 'react-native';
import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import { ChoiceSheet, type Choice } from '@/components/ChoiceSheet';
import { InfoCard } from '@/components/InfoCard';
import { Notice } from '@/components/Notice';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import type { PeriodBudgets } from '@/data/budgets/periodBudgets';
import type { Category } from '@/data/types';
import { dayInMonth, monthOf } from '@/domain/bills/schedule';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, type Money } from '@/domain/money';
import { periodAt, type StartDayHistory } from '@/domain/period';
import type { InputProblems } from '@/domain/records/inputError';
import { cleanName, nameProblem } from '@/domain/records/names';
import { useData } from '@/hooks/DataProvider';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { usePeriodBudgets } from '@/hooks/queries/useBudgets';
import { useCategories } from '@/hooks/queries/useCategories';
import { useClock } from '@/hooks/useClock';
import { formatDateRange, formatDay, t } from '@/i18n';
import { AmountPanel } from './AmountPanel';
import { reminderOf, type BillDraft, type DraftBudget } from './billDraft';
import { amountField, scheduleField } from './fieldTexts';
import { LimitQuestion } from './LimitQuestion';
import { PaymentsPanel } from './PaymentsPanel';
import { ReminderPanel, reminderText } from './ReminderPanel';
import { SchedulePanel } from './SchedulePanel';

type Panel = 'amount' | 'budget' | 'schedule' | 'payments' | 'reminder';

interface BillFieldsProps {
  draft: BillDraft;
  start: BillDraft;
  onChange: (patch: Partial<BillDraft>) => void;
  dueDate: LocalDate;
  today: LocalDate;
  history: StartDayHistory;
  problems: InputProblems;
  smallestPayments?: number;
  lastAmount?: Money;
  isEdit?: boolean;
}

const categoryIdOf = (budget: DraftBudget) =>
  budget.type === 'existing' ? budget.categoryId : null;

const iconOf = (category?: Category) =>
  category && isCategoryIconName(category.icon) ? category.icon : 'category';

const userLimitOf = (data: PeriodBudgets | undefined, categoryId: string | null) =>
  data?.budgets.find(({ category, rule }) => category.id === categoryId && rule.typed !== null);

export function BillFields({
  draft,
  start,
  onChange,
  dueDate,
  today,
  history,
  problems,
  smallestPayments = 1,
  lastAmount,
  isEdit = false,
}: BillFieldsProps) {
  const context = useData();
  const clock = useClock();
  const [panel, setPanel] = useState<Panel | null>(null);
  const duePeriod = periodAt(dueDate, history);
  const categories = useCategories();
  const currentBudgets = usePeriodBudgets();
  const dueBudgets = usePeriodBudgets(duePeriod.start);
  const failed = categories.error ?? currentBudgets.error ?? dueBudgets.error;
  if (failed) throw failed;

  const { name, amount, isChanging, schedule, payments, budget } = draft;
  const expense = categories.data?.expense ?? [];
  const all = [...expense, ...(categories.data?.archived ?? [])];
  const currentId = categoryIdOf(start.budget);
  const chosenId = categoryIdOf(budget);
  const chosen = all.find(({ id }) => id === chosenId);
  const isNamedAfter = (category: Category) =>
    nameProblem(name, [nameOfCategory(category)]) === 'taken';
  const namesake = expense.find(isNamedAfter);
  const moment = { today, isAfterNine: clock(context.now()) >= '09.00' };
  const reminder = reminderOf(draft, dueDate, moment);
  const dayText = (date: LocalDate) => formatDay(partsOf(date), partsOf(today), 'dayMonth');
  const periodText = formatDateRange(partsOf(duePeriod.start), partsOf(duePeriod.end));

  const userLimit = userLimitOf(dueBudgets.data, chosenId);
  const isAsked =
    panel === null && chosenId !== currentId && draft.addsToLimit === null && amount !== null;
  const question =
    isAsked && chosen && userLimit && amount.amount > 0
      ? { name: nameOfCategory(chosen), period: duePeriod, limit: userLimit.use.limit, amount }
      : null;

  const close = () => setPanel(null);
  const change = (patch: Partial<BillDraft>) => {
    close();
    onChange(patch);
  };

  const limitDetail = (categoryId: string) => {
    const now = userLimitOf(currentBudgets.data, categoryId);
    if (now) return t('billForm.budgetLimit', { amount: formatMoney(now.use.limit) });
    const later = userLimitOf(dueBudgets.data, categoryId);
    if (!later) return undefined;
    return t('billForm.budgetLimitFrom', {
      amount: formatMoney(later.use.limit),
      date: dayText(duePeriod.start),
    });
  };
  const categoryChoice = (category: Category, detail?: string): Choice<string> => ({
    value: category.id,
    title: nameOfCategory(category),
    detail,
    icon: iconOf(category),
    tone: categoryIconTones[iconOf(category)],
  });
  const current = all.find(({ id }) => id === currentId);
  const shownName = cleanName(name);
  const first: Choice<string> = namesake
    ? categoryChoice(namesake, t('billForm.budgetExistingDetail'))
    : {
        value: 'new',
        title: shownName || t('billForm.budgetNewDetail'),
        detail: shownName ? t('billForm.budgetNewDetail') : undefined,
        icon: 'category',
      };
  const budgetChoices: Choice<string>[] = [
    ...(current && current.id !== namesake?.id
      ? [categoryChoice(current, t('billForm.budgetCurrentDetail'))]
      : []),
    first,
    ...expense
      .filter(({ id }) => id !== namesake?.id && id !== currentId)
      .map((category) => categoryChoice(category, limitDetail(category.id))),
    {
      value: 'none',
      title: t('billForm.budgetCard'),
      detail: t('billForm.budgetCardDetail'),
      icon: 'card',
    },
  ];
  const selectBudget = (value: string) => {
    const next: DraftBudget =
      value === 'new' || value === 'none'
        ? { type: value }
        : { type: 'existing', categoryId: value };
    const isCurrent = categoryIdOf(next) === currentId;
    change({ budget: next, addsToLimit: isCurrent ? start.addsToLimit : null });
  };

  const newBudgetLabel = () => {
    if (!isChanging) return t('billForm.budgetNewLabel');
    return amount
      ? t('billForm.budgetNewEstimate', { amount: formatMoney(amount) })
      : t('billForm.budgetNewNoLimit');
  };
  const budgetValue =
    budget.type === 'none'
      ? t('billForm.budgetCard')
      : budget.type === 'new'
        ? shownName || undefined
        : chosen && nameOfCategory(chosen);
  const nameError =
    problems.name &&
    {
      empty: t('billForm.nameMissing'),
      too_long: t('recordEntry.errorNameLong'),
      taken: t('billForm.nameTaken', { name: shownName }),
    }[problems.name as 'empty' | 'too_long' | 'taken'];
  const isEstimateHidden = isEdit && isChanging;
  const amountShown = amountField(isEstimateHidden ? { ...draft, amount: null } : draft);
  const scheduleShown = scheduleField(schedule, dueDate, today);
  const isShortMonth = schedule.kind === 'monthly' && schedule.day >= 29;
  const isMoved = isShortMonth && dueDate !== dayInMonth(monthOf(dueDate), schedule.day);
  const scheduleLabel =
    isEdit && schedule.kind !== 'once' && (!isShortMonth || isMoved)
      ? t('billChange.nextDate', { date: dayText(dueDate) })
      : scheduleShown.label;

  return (
    <>
      <View>
        <SelectField
          {...amountShown}
          icon="cash"
          placeholder={amountShown.value}
          error={
            problems.amount &&
            t(
              problems.amount === 'too_large'
                ? 'recordEntry.errorAmountLarge'
                : 'billForm.amountMissing',
            )
          }
          onPress={() => setPanel('amount')}
        />
        <TextField
          label={t('billForm.nameLabel')}
          icon="text"
          error={nameError}
          value={name}
          onChangeText={(next) => onChange({ name: next })}
        />
        <SelectField
          label={budget.type === 'new' ? newBudgetLabel() : t('billForm.budgetLabel')}
          icon={iconOf(chosen)}
          tone={categoryIconTones[iconOf(chosen)]}
          value={budgetValue}
          placeholder={t('billForm.budgetNewDetail')}
          onPress={() => setPanel('budget')}
        />
        <SelectField
          {...scheduleShown}
          label={scheduleLabel}
          value={
            isEdit && schedule.kind === 'monthly'
              ? t('billForm.dateDay', { day: schedule.day })
              : scheduleShown.value
          }
          icon="calendar"
          placeholder={scheduleShown.value}
          onPress={() => setPanel('schedule')}
        />
        {schedule.kind === 'monthly' && (
          <SelectField
            label={t('billForm.paymentsLabel')}
            icon="records"
            value={
              payments === null
                ? t('billForm.paymentsAlways')
                : t('billForm.paymentsValue', { count: payments })
            }
            placeholder={t('billForm.paymentsAlways')}
            onPress={() => setPanel('payments')}
          />
        )}
        <SelectField
          label={t('billForm.reminderLabel')}
          icon={reminder === null ? 'bellOff' : 'bell'}
          value={reminderText(reminder)}
          placeholder={t('billForm.reminderLabel')}
          onPress={() => setPanel('reminder')}
        />
      </View>
      {chosen && chosen.id !== currentId && isNamedAfter(chosen) && (
        <Notice text={t('billForm.budgetExisting', { name: nameOfCategory(chosen) })} />
      )}
      {budget.type === 'none' && <InfoCard text={t('billForm.cardNote')} />}
      {!isEdit && schedule.kind === 'once' && budget.type === 'new' && shownName !== '' && (
        <InfoCard text={t('billForm.onceArchive', { name: shownName })} />
      )}
      {schedule.kind === 'yearly' && budget.type !== 'none' && amount && amount.amount > 0 && (
        <InfoCard
          title={t('billForm.yearlyCardTitle')}
          text={t('billForm.yearlyCardText', {
            amount: formatMoney(amount),
            period: periodText,
          })}
        />
      )}
      <AmountPanel
        isOpen={panel === 'amount'}
        value={draft}
        offersEstimate={!isEdit && budget.type !== 'none'}
        lastAmount={isEdit && budget.type !== 'none' ? lastAmount : undefined}
        onSave={change}
        onClose={close}
      />
      <ChoiceSheet
        isOpen={panel === 'budget'}
        title={t('billForm.budgetLabel')}
        text={t('billForm.budgetText')}
        closeLabel={t('common.close')}
        choices={budgetChoices}
        selected={chosenId ?? budget.type}
        onSelect={selectBudget}
        onClose={close}
      />
      <SchedulePanel
        isOpen={panel === 'schedule'}
        value={schedule}
        today={today}
        onSave={(next) => change({ schedule: next })}
        onClose={close}
      />
      <PaymentsPanel
        isOpen={panel === 'payments'}
        value={payments}
        smallest={smallestPayments}
        onSave={(next) => change({ payments: next })}
        onClose={close}
      />
      <ReminderPanel
        isOpen={panel === 'reminder'}
        value={reminder}
        dueDate={dueDate}
        moment={moment}
        isOnce={schedule.kind === 'once'}
        onSelect={(next) => change({ reminder: next })}
        onClose={close}
      />
      <LimitQuestion
        question={question}
        onAnswer={(addsToLimit) => onChange({ addsToLimit })}
        onClose={() => onChange({ budget: start.budget, addsToLimit: start.addsToLimit })}
      />
    </>
  );
}
