import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { hasCode } from '@/data/sync/syncRequest';
import { useApprovePhone, useReadPhoneQr } from '@/hooks/queries/useSyncState';
import { useSync } from '@/hooks/SyncProvider';
import { useCamera } from '@/hooks/useCamera';
import { useBack } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { ActiveGate } from './ActiveGate';
import { CameraOff } from './CameraOff';
import { ConnectEnd, type ConnectResult } from './ConnectEnd';
import { FailurePage } from './FailurePage';
import { PasswordStep } from './PasswordStep';
import { ScanPage } from './ScanPage';
import { isUncertain } from './syncErrors';

type Request = Parameters<ReturnType<typeof useApprovePhone>['send']>[0]['request'];
type Step = 'scan' | 'ask' | 'password' | ConnectResult;

export function ConnectScreen() {
  return <ActiveGate>{({ account }) => <Connect email={account.email} />}</ActiveGate>;
}

const failure = () => ({
  title: t('syncPhones.connectFailed'),
  effect: t('syncPhones.connectFailedEffect'),
  info: t('syncPhones.connectFailedInfo'),
});

function Connect({ email }: { email: string }) {
  const goBack = useBack();
  const isAllowed = useCamera();
  const { activity } = useSync();
  const read = useReadPhoneQr();
  const approve = useApprovePhone();
  const [step, setStep] = useState<Step>('scan');
  const [request, setRequest] = useState<Request | null>(null);
  const [isPermissionOld, setIsPermissionOld] = useState(false);

  const scan = () => {
    if (approve.isPending) return;
    approve.reset();
    setIsPermissionOld(false);
    setStep('scan');
  };
  usePreventRemove(step === 'password', scan);

  if (read.error) throw read.error;
  const header = t('syncPhones.connect');
  if (step === 'password' && request) {
    if (approve.error) {
      return (
        <FailurePage
          {...failure()}
          header={header}
          error={approve.error}
          onRetry={approve.reset}
          onBack={scan}
        />
      );
    }
    return (
      <PasswordStep
        header={header}
        text={t('syncPhones.connectPassword')}
        confirmLabel={t('syncPhones.connectOpen')}
        isBusy={approve.isPending}
        purpose="add_phone"
        wrongHelp={t('syncPhones.connectPasswordHelp')}
        notice={isPermissionOld ? t('sync.permissionOld') : null}
        failure={failure()}
        onPermission={(permission) =>
          approve.send(
            { request, permission },
            {
              onSuccess: () => setStep('done'),
              onError: (error) => {
                if (hasCode(error, 'permission_refused')) {
                  approve.reset();
                  setIsPermissionOld(true);
                } else if (hasCode(error, 'join_not_valid')) {
                  approve.reset();
                  setStep('wrong');
                } else if (isUncertain(error)) {
                  approve.reset();
                  setStep('unsure');
                }
              },
            },
          )
        }
        onBack={scan}
      />
    );
  }
  if (step !== 'scan' && step !== 'ask' && step !== 'password') {
    return <ConnectEnd end={step} email={email} onScan={scan} onLeave={goBack} />;
  }
  if (isAllowed === false) return <CameraOff onBack={goBack} />;
  return (
    <>
      <ScanPage
        isPaused={isAllowed === null || step !== 'scan' || read.isPending}
        onBack={goBack}
        onText={(text) =>
          read.send(text, {
            onSuccess: (result) => {
              if (result.code !== 'ok') setStep('wrong');
              else if (activity.trouble === 'no_internet') setStep('offline');
              else {
                setRequest(result.request);
                setStep('ask');
              }
            },
          })
        }
      />
      <ConfirmSheet
        isOpen={step === 'ask'}
        icon="phone"
        question={t('syncPhones.connectAsk')}
        effect={t('syncPhones.connectAskText')}
        confirmLabel={t('account.deleteNext')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => setStep('password')}
        onCancel={scan}
      />
    </>
  );
}
