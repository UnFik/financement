import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { isLargeText } from '@/components/largeText';
import { Notice } from '@/components/Notice';
import { hasCode } from '@/data/sync/syncRequest';
import type { SelectionResult } from '@/data/sync/questions';
import type { Send } from '@/hooks/queries/useSend';
import { useBack } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import type { AnswerView } from './answerView';
import { VersionBlocks } from './VersionBlocks';
import { VersionPhones } from './VersionPhones';

const atProblem = { mark: 'problem' } as const;

const problemTexts = {
  changed: { title: 'syncQuestions.newVersions', text: 'syncQuestions.newVersionsText' },
  not_ready: { title: 'syncQuestions.notReady', text: 'syncQuestions.notReadyText' },
  tooLarge: { title: 'syncQuestions.tooLarge', text: 'syncQuestions.tooLargeText' },
  failed: { title: 'syncQuestions.failed', text: 'syncQuestions.failedText' },
} as const;

export function AnswerPage<Answer>({
  view,
  choice,
}: {
  view: AnswerView<Answer>;
  choice: Send<Answer, SelectionResult>;
}) {
  const goBack = useBack();
  const { fontScale } = useWindowDimensions();
  const [sent, setSent] = useState<string>();
  const [result, setResult] = useState<'changed' | 'not_ready' | null>(null);
  const problem = choice.error
    ? hasCode(choice.error, 'too_large')
      ? 'tooLarge'
      : 'failed'
    : result;
  return (
    <AccountPage
      header={view.header}
      onBack={goBack}
      art={view.phones && <VersionPhones phones={view.phones} />}
      title={view.title}
      text={view.text}
      problem={problem && atProblem}
      footer={view.choices.map(({ id, label, variant, answer }) => (
        <Button
          key={id}
          label={label}
          variant={variant ?? 'main'}
          isBusy={choice.isPending && sent === id}
          isDisabled={choice.isPending && sent !== id}
          onPress={() => {
            setSent(id);
            setResult(null);
            choice.send(answer, {
              onSuccess: (saved) => {
                if (saved !== 'saved') setResult(saved);
              },
            });
          }}
        />
      ))}
    >
      {problem && (
        <Notice
          kind="error"
          title={t(problemTexts[problem].title)}
          text={t(problemTexts[problem].text)}
        />
      )}
      {view.blocks && <VersionBlocks blocks={view.blocks} />}
      <InfoCard text={view.info} hasIcon={!isLargeText(fontScale)} />
    </AccountPage>
  );
}
