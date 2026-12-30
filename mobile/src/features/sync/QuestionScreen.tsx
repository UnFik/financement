import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { ChoiceRow } from '@/components/ChoiceSheet';
import { InfoCard } from '@/components/InfoCard';
import { Notice } from '@/components/Notice';
import { hasCode } from '@/data/sync/syncRequest';
import { useChooseVersion, useQuestions } from '@/hooks/queries/useQuestions';
import { useChangeTime } from '@/hooks/useChangeTime';
import { useBack } from '@/hooks/useLeaveAccount';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { gap } from '@/theme';
import { ActiveGate } from './ActiveGate';
import { BillQuestionPage, RoutineAmountPage } from './BillQuestionPage';
import { isRoutineAmount, routineAmountPage } from './billViews';
import { BudgetQuestionPage } from './BudgetQuestionPage';
import {
  cardTitle,
  choiceText,
  explanationOf,
  headerText,
  infoText,
  otherValues,
  phoneViews,
  titleText,
} from './questionTexts';
import { showQuestion, type ShownQuestion, type ShownVersion } from './questionVersions';
import { VersionPhones } from './VersionPhones';
import { isLargeText } from '@/components/largeText';
const atProblem = { mark: 'problem' } as const;

export function QuestionScreen() {
  return <ActiveGate>{() => <OpenQuestion />}</ActiveGate>;
}

function OpenQuestion() {
  const { type, id } = useLocalSearchParams<{ type: string; id: string }>();
  const goBack = useBack();
  const today = useToday();
  const { data, error } = useQuestions();
  if (error) throw error;
  if (!data) return null;
  const question = data.questions.find(({ item }) => item.type === type && item.id === id);
  if (question) {
    const shown = showQuestion(question, data, today);
    if (!isRoutineAmount(shown)) return <QuestionPage shown={shown} />;
    return <RoutineAmountPage view={(screen) => routineAmountPage(shown, data, today, screen)} />;
  }
  const bill = data.bills.find(({ question: it }) => it.kind === type && it.id === id);
  if (bill) return <BillQuestionPage key={id} entry={bill} data={data} />;
  const budget = data.budget.questions.find((it) => it.kind === type && it.id === id);
  if (budget) return <BudgetQuestionPage key={budget.id} question={budget} data={data} />;
  return (
    <AccountPage
      header={t('syncQuestions.header')}
      onBack={goBack}
      picture="syncDone"
      title={t('syncQuestions.answered')}
      text={t('syncQuestions.answeredText')}
      footer={<Button label={t('common.back')} onPress={goBack} />}
    />
  );
}

type Problem = 'newVersions' | 'notReady' | 'tooLarge' | 'failed';

const problemTexts = {
  newVersions: { title: 'syncQuestions.newVersions', text: 'syncQuestions.newVersionsText' },
  notReady: { title: 'syncQuestions.notReady', text: 'syncQuestions.notReadyText' },
  tooLarge: { title: 'syncQuestions.tooLarge', text: 'syncQuestions.tooLargeText' },
  failed: { title: 'syncQuestions.failed', text: 'syncQuestions.failedText' },
} as const;

function QuestionPage({ shown }: { shown: ShownQuestion }) {
  const { question, versions } = shown;
  const goBack = useBack();
  const { fontScale } = useWindowDimensions();
  const choice = useChooseVersion(goBack);
  const [selectedId, setSelectedId] = useState<string>();
  const [savedId, setSavedId] = useState<string>();
  const [result, setResult] = useState<Problem | null>(null);
  const isList = versions.length > 2 || isLargeText(fontScale);
  const selected = versions.find(({ id }) => id === selectedId);
  const problem = choice.error
    ? hasCode(choice.error, 'too_large')
      ? 'tooLarge'
      : 'failed'
    : result;

  const save = ({ id }: ShownVersion) => {
    setSavedId(id);
    setResult(null);
    choice.send(
      { item: question.item, versionId: id, seen: versions.map((version) => version.id) },
      {
        onSuccess: (answer) => {
          if (answer !== 'saved') setResult(answer === 'changed' ? 'newVersions' : 'notReady');
        },
      },
    );
  };
  return (
    <AccountPage
      header={headerText(shown)}
      onBack={goBack}
      art={isList ? undefined : <VersionPhones phones={phoneViews(shown)} />}
      title={titleText(shown)}
      text={explanationOf(shown)}
      problem={problem && atProblem}
      footer={
        isList ? (
          <Button
            label={selected ? choiceText(shown, selected) : t('syncQuestions.selectOne')}
            isDisabled={!selected}
            isBusy={choice.isPending}
            onPress={() => selected && save(selected)}
          />
        ) : (
          [...versions]
            .sort((first, second) => Number(first.isDeleted) - Number(second.isDeleted))
            .map((version) => (
              <Button
                key={version.id}
                label={choiceText(shown, version)}
                variant={version.isDeleted ? 'second' : 'main'}
                isBusy={choice.isPending && savedId === version.id}
                isDisabled={choice.isPending && savedId !== version.id}
                onPress={() => save(version)}
              />
            ))
        )
      }
    >
      {problem && (
        <Notice
          kind="error"
          title={t(problemTexts[problem].title)}
          text={t(problemTexts[problem].text)}
        />
      )}
      {isList && <VersionList shown={shown} selectedId={selected?.id} onSelect={setSelectedId} />}
      <InfoCard text={infoText(shown)} />
    </AccountPage>
  );
}

interface VersionListProps {
  shown: ShownQuestion;
  selectedId?: string;
  onSelect: (id: string) => void;
}

function VersionList({ shown, selectedId, onSelect }: VersionListProps) {
  const changeTime = useChangeTime();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={titleText(shown)} style={styles.list}>
      {shown.versions.map((version) => (
        <ChoiceRow
          key={version.id}
          choice={{
            value: version.id,
            title: cardTitle(shown, version),
            detail: detailOf(version, version.time === null ? null : changeTime(version.time).text),
            icon: version.isDeleted ? 'delete' : 'phone',
            tone: version.isDeleted ? 'rose' : 'lilac',
          }}
          isCard
          isSelected={version.id === selectedId}
          onPress={() => onSelect(version.id)}
        />
      ))}
    </View>
  );
}

function detailOf(version: ShownVersion, time: string | null): string {
  const phone = version.isDeleted
    ? t('syncQuestions.deletedOn', { phone: version.phone })
    : version.phone;
  return [
    time === null ? phone : t('syncQuestions.phoneAndTime', { phone, time }),
    version.isShown && t('syncQuestions.inUse'),
    ...otherValues(version),
  ]
    .filter(Boolean)
    .join('. ');
}

const styles = StyleSheet.create({ list: { gap: gap.inline } });
