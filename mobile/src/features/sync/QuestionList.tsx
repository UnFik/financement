import { View } from 'react-native';
import { InfoCard } from '@/components/InfoCard';
import { ListRow } from '@/components/ListRow';
import { useOpenQuestion } from '@/hooks/queries/useQuestions';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { routineRecordDetail, type BillRow } from './billViews';
import type { BudgetRow } from './budgetViews';
import { rowDetail } from './questionTexts';
import type { ShownQuestion } from './questionVersions';

export const hasOnlyRecords = (questions: readonly ShownQuestion[]) =>
  questions.every(({ question }) => question.item.type === 'record');

export function questionsHeadline(
  questions: readonly ShownQuestion[],
  others: readonly (BudgetRow | BillRow)[],
  isOffline: boolean,
) {
  const count = questions.length + others.length;
  const onlyRecords = others.length === 0 && hasOnlyRecords(questions);
  const isOnTwoPhones = questions.every(({ versions }) => versions.length === 2);
  const text =
    onlyRecords && isOnTwoPhones ? 'syncQuestions.recordsText' : 'syncQuestions.dataText';
  return {
    title: t(onlyRecords ? 'syncQuestions.recordCount' : 'syncQuestions.dataCount', { count }),
    text: t(isOffline ? 'sync.activeQuestionsOffline' : text),
  };
}

export function QuestionList({
  questions,
  budgets,
  bills,
}: {
  questions: readonly ShownQuestion[];
  budgets: readonly BudgetRow[];
  bills: readonly BillRow[];
}) {
  const open = useOpenQuestion();
  const today = useToday();
  const onlyRecords = budgets.length + bills.length === 0 && hasOnlyRecords(questions);
  return (
    <>
      <View>
        {questions.map((shown) => (
          <ListRow
            key={`${shown.question.item.type} ${shown.question.item.id}`}
            {...shown.look}
            title={shown.name}
            detail={routineRecordDetail(shown, today) ?? rowDetail(shown, onlyRecords)}
            action={t('syncQuestions.open')}
            hasArrow
            onPress={() => open(shown.question.item)}
          />
        ))}
        {[...budgets, ...bills].map(({ question, title, detail, look }) => (
          <ListRow
            key={`${question.kind} ${question.id}`}
            {...look}
            title={title}
            detail={detail}
            action={t('syncQuestions.open')}
            hasArrow
            onPress={() => open({ type: question.kind, id: question.id })}
          />
        ))}
      </View>
      <InfoCard text={t('syncQuestions.later')} />
    </>
  );
}
