import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { AccountPage } from '@/components/AccountPage';
import { useFirstCode } from '@/hooks/queries/useSyncState';
import { useFirstStart } from '@/hooks/FirstStart';
import { useGoTo } from '@/hooks/useGoTo';
import { useBack, useLeaveAccount } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { CodePage } from './CodePage';
import { ConsentPage } from './ConsentPage';
import { FailurePage } from './FailurePage';
import { GroupsPage } from './GroupsPage';
import { StartWaiting } from './StatePages';
import { SyncGate, type SyncView } from './SyncGate';

export function StartScreen() {
  return <SyncGate>{(view) => <Start {...view} />}</SyncGate>;
}

const beforeStart = ['not_started', 'code_not_stored', 'stopped', 'copy_replaced'];

function Start({ status: { state }, count }: SyncView) {
  const goBack = useBack();
  const leave = useLeaveAccount();
  const start = useFirstStart();
  const [step, setStep] = useState<'consent' | 'code' | 'type'>(
    state === 'code_not_stored' ? 'code' : 'consent',
  );
  const [refusal, setRefusal] = useState<Error | null>(null);
  const isCodeStep = step !== 'consent';
  const code = useFirstCode(isCodeStep && !start.isWaiting);
  const isReset = isCodeStep && code.data !== undefined && state === 'not_started';
  const isOver = isReset || !beforeStart.includes(state);
  const { isSending, isWaiting } = start;

  const goToCode = () => {
    if (isSending) return;
    setRefusal(null);
    setStep('code');
  };
  const isTyping = step === 'type' && !isWaiting;
  const allowLeave = usePreventRemove(!isOver && isTyping, goToCode);
  useGoTo(isOver ? '/account/sync' : null, allowLeave);

  if (isOver) return null;
  if (isWaiting) return <StartWaiting count={count} />;
  if (step === 'consent') {
    return (
      <ConsentPage count={count} onAgree={() => setStep('code')} onRefuse={leave} onBack={goBack} />
    );
  }
  const error = refusal ?? code.error;
  if (error) {
    return (
      <FailurePage
        header={t('sync.codeHeader')}
        error={error}
        title={t(refusal ? 'sync.startRefused' : 'sync.startFailed')}
        effect={t('sync.startFailedEffect')}
        isBusy={code.isFetching}
        onRetry={() => {
          if (refusal) goToCode();
          else void code.refetch();
        }}
        onBack={refusal ? goToCode : goBack}
      />
    );
  }
  if (!code.data) return <AccountPage header={t('sync.codeHeader')} onBack={goBack} />;
  if (step === 'code') {
    return (
      <CodePage
        title={t('sync.codeTitle')}
        text={t('sync.codeText')}
        info={t('sync.codeNext')}
        code={code.data.code}
        onSaved={() => setStep('type')}
        onBack={goBack}
      />
    );
  }
  return (
    <GroupsPage
      question={code.data}
      text={t('sync.groupsText')}
      confirmLabel={t('sync.startTurnOn')}
      isBusy={isSending}
      onAnswer={(answer) => start.send(answer, setRefusal)}
      onShowCode={goToCode}
      onBack={goToCode}
    />
  );
}
