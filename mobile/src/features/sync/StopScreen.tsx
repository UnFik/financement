import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { PairCard } from '@/components/PairCard';
import { hasCode } from '@/data/sync/syncRequest';
import { useStopSync } from '@/hooks/queries/useSyncState';
import { useGoTo } from '@/hooks/useGoTo';
import { useBack } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { FailurePage } from './FailurePage';
import { PasswordStep } from './PasswordStep';
import { isUncertain } from './syncErrors';
import { SyncGate, type SyncView } from './SyncGate';

export function StopScreen() {
  return <SyncGate>{(view) => <Stop {...view} />}</SyncGate>;
}

function Stop({ status: { state } }: SyncView) {
  const goBack = useBack();
  const stop = useStopSync();
  const [isAsking, setIsAsking] = useState(false);
  const isOver = state !== 'active' && !stop.error;
  const goToStart = () => {
    if (stop.isPending) return;
    stop.reset();
    setIsAsking(false);
  };
  const allowLeave = usePreventRemove(!isOver && isAsking, goToStart);
  useGoTo(isOver ? '/account/sync' : null, allowLeave);

  if (isOver) return null;
  if (!isAsking) {
    return (
      <AccountPage
        header={t('sync.stopHeader')}
        onBack={goBack}
        picture="stopped"
        title={t('sync.stopTitle')}
        text={t('sync.stopText')}
        footer={
          <>
            <Button label={t('sync.stopButton')} onPress={() => setIsAsking(true)} />
            <Button label={t('common.cancel')} variant="second" onPress={goBack} />
          </>
        }
      >
        <PairCard
          values={[
            { label: t('sync.onPhone'), value: t('sync.stopKept') },
            { label: t('sync.stopOnServer'), value: t('sync.stopDeleted') },
          ]}
        />
        <InfoCard text={t('sync.stopBackup')} />
      </AccountPage>
    );
  }
  const isPermissionOld = hasCode(stop.error, 'permission_refused');
  if (stop.error && !isPermissionOld) {
    const isUnknown = isUncertain(stop.error);
    return (
      <FailurePage
        header={t('sync.stopHeader')}
        error={stop.error}
        title={t(isUnknown ? 'sync.stopUnknown' : 'sync.stopFailed')}
        effect={t(isUnknown ? 'sync.stopUnknownText' : 'sync.stopEffect')}
        onRetry={stop.reset}
        onBack={goToStart}
      />
    );
  }
  return (
    <PasswordStep
      header={t('sync.stopHeader')}
      text={t('sync.stopPassword')}
      confirmLabel={t('sync.stopButton')}
      isBusy={stop.isPending}
      purpose="delete_copy"
      wrongHelp={t('sync.stopPasswordHelp')}
      notice={isPermissionOld ? t('sync.permissionOld') : null}
      failure={{ title: t('sync.stopFailed'), effect: t('sync.stopEffect') }}
      onPermission={(permission) => stop.send(permission)}
      onBack={goToStart}
    />
  );
}
