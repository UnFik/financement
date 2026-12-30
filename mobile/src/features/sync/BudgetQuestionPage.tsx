import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { ChoiceRow } from '@/components/ChoiceSheet';
import { InfoCard } from '@/components/InfoCard';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import type { BudgetQuestion } from '@/data/sync/budgetQuestions';
import { hasCode } from '@/data/sync/syncRequest';
import { localDateAt } from '@/domain/localDate';
import { useData } from '@/hooks/DataProvider';
import { useChooseBudgetAnswer, type Questions } from '@/hooks/queries/useQuestions';
import { useDeleteRefund } from '@/hooks/queries/useRefunds';
import { useChangeTime } from '@/hooks/useChangeTime';
import { useBack } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { BudgetCards } from './BudgetCards';
import { budgetPage, type BudgetAction } from './budgetViews';
import { chosenLimit } from './chosenLimit';
import { GroupOptions } from './GroupOptions';
import { VersionBlocks } from './VersionBlocks';
import { VersionPhones } from './VersionPhones';
import { isLargeText } from '@/components/largeText';
const atProblem = { mark: 'problem' } as const;

const problemTexts = {
  changed: { title: 'syncQuestions.newVersions', text: 'syncQuestions.newVersionsText' },
  not_ready: { title: 'syncQuestions.notReady', text: 'syncQuestions.notReadyText' },
  tooLarge: { title: 'syncQuestions.tooLarge', text: 'syncQuestions.tooLargeText' },
  failed: { title: 'syncQuestions.failed', text: 'syncQuestions.failedText' },
} as const;

export function BudgetQuestionPage({
  question,
  data,
}: {
  question: BudgetQuestion;
  data: Questions;
}) {
  const router = useRouter();
  const goBack = useBack();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { fontScale } = useWindowDimensions();
  const changeTime = useChangeTime();
  const isLarge = isLargeText(fontScale);
  const { timeZone } = useData();
  const page = budgetPage(
    question,
    data,
    isLarge,
    (time) => changeTime(time).text,
    (time) => localDateAt(time, timeZone()),
  );
  const choice = useChooseBudgetAnswer();
  const deletion = useDeleteRefund();
  const [selectedId, setSelectedId] = useState<string | undefined>(page.firstRadio);
  const [sent, setSent] = useState<string>();
  const [result, setResult] = useState<'changed' | 'not_ready' | null>(null);
  const selected = (page.radios ?? page.options)?.find(({ id }) => id === selectedId)?.id;
  const choices = page.choices(selected);
  const error = choice.error ?? deletion.error;
  const problem = error ? (hasCode(error, 'too_large') ? 'tooLarge' : 'failed') : result;
  const isBusy = choice.isPending || deletion.isPending;

  const leave = (optionId: string) => {
    const toBudgets = from === 'budgets' || question.kind === 'group';
    const chosen = toBudgets ? chosenLimit(question, data, optionId) : null;
    if (chosen) {
      router.dismissTo({ pathname: '/budgets', params: chosen });
      return;
    }
    if (from === 'start' && question.kind === 'start_day') {
      const day = question.options.find(({ id }) => id === optionId)?.startDay;
      router.dismissTo({ pathname: '/start-day', params: { chosen: String(day) } });
      return;
    }
    goBack();
  };

  const run = (action: BudgetAction) => {
    if (action.type === 'editExpense' || action.type === 'editRefund') {
      if (question.kind !== 'refunds') return;
      const id = question.expenseId;
      if (action.type === 'editExpense') {
        router.navigate({ pathname: '/records/[id]/edit', params: { id } });
      } else {
        router.navigate({
          pathname: '/records/[id]/refund',
          params: { id, refundId: action.refundId },
        });
      }
      return;
    }
    if (action.type === 'deleteRefund') {
      deletion.mutate(action.refundId, { onSuccess: goBack });
      return;
    }
    const { optionId } = action;
    setSent(optionId);
    setResult(null);
    choice.send(
      {
        id: question.id,
        optionId,
        seen: question.options.map(({ id }) => id),
      },
      {
        onSuccess: (answer) => {
          if (answer.result === 'saved') leave(optionId);
          else setResult(answer.result);
        },
      },
    );
  };

  return (
    <AccountPage
      header={page.header}
      onBack={goBack}
      art={page.phones && <VersionPhones phones={page.phones} />}
      title={page.title}
      text={page.text}
      problem={problem && atProblem}
      footer={
        choices.length === 0 ? (
          <Button label={t('syncQuestions.selectOne')} isDisabled onPress={goBack} />
        ) : (
          choices.map(({ label, variant, action }) => (
            <Button
              key={label}
              label={label}
              variant={variant ?? 'main'}
              isBusy={isBusy && action.type === 'answer' && sent === action.optionId}
              isDisabled={isBusy && !(action.type === 'answer' && sent === action.optionId)}
              onPress={() => run(action)}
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
      {page.cards && <BudgetCards cards={page.cards} />}
      {page.options && (
        <GroupOptions
          label={page.title}
          options={page.options}
          selectedId={selected}
          onSelect={setSelectedId}
        />
      )}
      {page.blocks && <VersionBlocks blocks={page.blocks} />}
      {page.rows && (
        <View>
          {page.rows.map((row) => (
            <ListRow
              key={row.key}
              {...row.look}
              title={row.title}
              detail={row.detail}
              mark={row.mark}
              amount={row.amount}
            />
          ))}
        </View>
      )}
      {page.radios && (
        <View accessibilityRole="radiogroup" accessibilityLabel={page.title} style={styles.list}>
          {page.radios.map(({ id, title, detail, look }) => (
            <ChoiceRow
              key={id}
              choice={{ value: id, title, detail, ...look }}
              isCard
              isSelected={id === selected}
              onPress={() => setSelectedId(id)}
            />
          ))}
        </View>
      )}
      <InfoCard
        text={page.info}
        hasIcon={!isLarge || (question.kind !== 'refund' && question.kind !== 'group')}
      />
    </AccountPage>
  );
}

const styles = StyleSheet.create({ list: { gap: gap.inline, paddingHorizontal: margin.card } });
