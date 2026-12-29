import { usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { InfoCard } from '@/components/InfoCard';
import { hasCode } from '@/data/sync/syncRequest';
import { useStopSync } from '@/hooks/queries/useSyncState';
import { useBack, useLeaveAccount } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { FailurePage } from './FailurePage';
import { OpenGate } from './OpenGate';
import { PasswordStep } from './PasswordStep';
import { isUncertain } from './syncErrors';

export function LostScreen() {
  return (
    <OpenGate>
      <Lost />
    </OpenGate>
  );
}

function Lost() {
  const goBack = useBack();
  const leave = useLeaveAccount();
  const router = useRouter();
  const deletion = useStopSync();
  const [step, setStep] = useState<'about' | 'question' | 'password'>('about');
  const goToStart = () => {
    if (deletion.isPending) return;
    deletion.reset();
    setStep('about');
  };
  usePreventRemove(step === 'password' && !deletion.isSuccess, goToStart);

  if (deletion.isSuccess) {
    return (
      <AccountPage
        header={t('sync.lockedHeader')}
        onBack={goBack}
        picture="stopped"
        title={t('sync.lostDone')}
        text={t('sync.lostDoneText')}
        footer={
          <>
            <Button
              label={t('sync.startTurnOn')}
              onPress={() => router.dismissTo('/account/sync/start')}
            />
            <Button label={t('sync.consentNo')} variant="second" onPress={leave} />
          </>
        }
      >
        <InfoCard text={t('sync.lostDoneInfo')} />
      </AccountPage>
    );
  }
  if (step !== 'password') {
    return (
      <>
        <AccountPage
          header={t('sync.lockedHeader')}
          onBack={goBack}
          picture="locked"
          title={t('sync.lockedLost')}
          text={t('sync.lostText')}
          footer={
            <>
              <Button label={t('sync.lostLater')} variant="second" onPress={goBack} />
              <Button
                label={t('sync.lostStart')}
                variant="second"
                onPress={() => setStep('question')}
              />
            </>
          }
        >
          <InfoCard text={t('sync.lostInfoLater')} />
          <InfoCard text={t('sync.lostInfoAccount')} />
        </AccountPage>
        <ConfirmSheet
          isOpen={step === 'question'}
          icon="delete"
          question={t('sync.lostQuestion')}
          effect={t('sync.lostQuestionText')}
          confirmLabel={t('account.deleteNext')}
          cancelLabel={t('common.cancel')}
          isDanger
          onConfirm={() => setStep('password')}
          onCancel={goToStart}
        />
      </>
    );
  }
  const isPermissionOld = hasCode(deletion.error, 'permission_refused');
  if (deletion.error && !isPermissionOld) {
    return (
      <FailurePage
        header={t('sync.lockedHeader')}
        error={deletion.error}
        title={t('sync.lostFailed')}
        effect={t(isUncertain(deletion.error) ? 'sync.lostUnknown' : 'sync.lostEffect')}
        onRetry={deletion.reset}
        onBack={goToStart}
      />
    );
  }
  return (
    <PasswordStep
      header={t('sync.lockedHeader')}
      text={t('sync.lostPassword')}
      confirmLabel={t('sync.lostStartConfirm')}
      isDanger
      isBusy={deletion.isPending}
      purpose="delete_copy"
      wrongHelp={t('sync.lostPasswordHelp')}
      notice={isPermissionOld ? t('sync.permissionOld') : null}
      failure={{
        title: t('sync.lostFailed'),
        effect: t('sync.lostEffect'),
        info: t('sync.lostFailedInfo'),
      }}
      onPermission={(permission) => deletion.send(permission)}
      onBack={goToStart}
    />
  );
}
