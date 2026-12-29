import { View } from 'react-native';
import { InfoCard } from '@/components/InfoCard';
import { ListRow } from '@/components/ListRow';
import { useOpenQuestion } from '@/hooks/queries/useQuestions';
import { t } from '@/i18n';
import { rowDetail } from './questionTexts';
import type { ShownQuestion } from './questionVersions';

export const hasOnlyRecords = (questions: readonly ShownQuestion[]) =>
  questions.every(({ question }) => question.item.type === 'record');

export function questionsHeadline(questions: readonly ShownQuestion[], isOffline: boolean) {
  const count = questions.length;
  const onlyRecords = hasOnlyRecords(questions);
  const isOnTwoPhones = questions.every(({ versions }) => versions.length === 2);
  const text =
    onlyRecords && isOnTwoPhones ? 'syncQuestions.recordsText' : 'syncQuestions.dataText';
  return {
    title: t(onlyRecords ? 'syncQuestions.recordCount' : 'syncQuestions.dataCount', { count }),
    text: t(isOffline ? 'sync.activeQuestionsOffline' : text),
  };
}

export function QuestionList({ questions }: { questions: readonly ShownQuestion[] }) {
  const open = useOpenQuestion();
  const onlyRecords = hasOnlyRecords(questions);
  return (
    <>
      <View>
        {questions.map((shown) => (
          <ListRow
            key={`${shown.question.item.type} ${shown.question.item.id}`}
            {...shown.look}
            title={shown.name}
            detail={rowDetail(shown, onlyRecords)}
            action={t('syncQuestions.open')}
            hasArrow
            onPress={() => open(shown.question.item)}
          />
        ))}
      </View>
      <InfoCard text={t('syncQuestions.later')} />
    </>
  );
}
