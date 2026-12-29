import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { AccountPage } from '@/components/AccountPage';
import type { AccountPictureName } from '@/components/AccountPicture';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { recordText } from '@/components/recordText';
import type { SyncStatus } from '@/data/sync/status';
import { useCopyCheck } from '@/hooks/queries/useSyncState';
import { useFirstStart } from '@/hooks/FirstStart';
import { useSync } from '@/hooks/SyncProvider';
import { useBack, useLeaveAccount } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { SignOutRow } from './SignOutRow';
import { SyncCard } from './SyncCard';
import { changeText } from './syncTexts';

interface StatePageProps {
  picture: AccountPictureName;
  title: string;
  text: string;
  infos?: readonly string[];
  action?: { label: string; onPress: () => void; isBusy?: boolean };
  laterLabel?: string;
  signOutOf?: SyncStatus;
  children?: ReactNode;
}

export function StatePage({
  picture,
  title,
  text,
  infos = [],
  action,
  laterLabel = t('sync.consentNo'),
  signOutOf,
  children,
}: StatePageProps) {
  const goBack = useBack();
  const leave = useLeaveAccount();
  return (
    <AccountPage
      header={t('sync.title')}
      onBack={goBack}
      picture={picture}
      title={title}
      text={text}
      footer={
        <>
          {action && <Button {...action} />}
          <Button label={laterLabel} variant="second" onPress={leave} />
        </>
      }
    >
      {children}
      {infos.map((info) => (
        <InfoCard key={info} text={info} />
      ))}
      {signOutOf && <SignOutRow status={signOutOf} />}
    </AccountPage>
  );
}

export function PhoneRemoved({ count }: { count: number }) {
  const router = useRouter();
  return (
    <StatePage
      picture="stopped"
      title={t('sync.phoneRemoved')}
      text={t('sync.phoneRemovedText', { records: recordText(count) })}
      infos={[t('sync.phoneRemovedInfo')]}
      action={{
        label: t('sync.signInAgain'),
        onPress: () => router.navigate('/account/sign-in'),
      }}
    />
  );
}

export function CodeMissing({ status, count }: { status: SyncStatus; count: number }) {
  const router = useRouter();
  const { isWaiting } = useFirstStart();
  if (isWaiting) return <StartWaiting count={count} />;
  return (
    <StatePage
      picture="code"
      title={t('sync.codeMissingTitle')}
      text={t('sync.codeMissingText')}
      action={{
        label: t('sync.continue'),
        onPress: () => router.replace('/account/sync/start'),
      }}
      laterLabel={t('sync.notNow')}
      signOutOf={status}
    >
      <SyncCard lastSyncAt={null} value={recordText(count)} />
    </StatePage>
  );
}

export function StartWaiting({ count }: { count: number }) {
  const { sendAgain, isSending } = useFirstStart();
  const { activity } = useSync();
  const isOffline = activity.trouble === 'no_internet';
  return (
    <StatePage
      picture={isOffline ? 'syncOffline' : 'noAnswer'}
      title={t('sync.startWaiting', { records: recordText(count) })}
      text={t(isOffline ? 'sync.startWaitingText' : 'sync.startWaitingServer')}
      action={{ label: t('sync.startNow'), isBusy: isSending, onPress: sendAgain }}
      laterLabel={t('account.home')}
    >
      <SyncCard lastSyncAt={null} value={recordText(count)} />
    </StatePage>
  );
}

export function StoppedHere({ status, count }: { status: SyncStatus; count: number }) {
  const router = useRouter();
  return (
    <StatePage
      picture="stopped"
      title={t('sync.stopped')}
      text={t('sync.stoppedText', { records: recordText(count) })}
      action={{
        label: t('sync.turnOnAgain'),
        onPress: () => router.replace('/account/sync/start'),
      }}
      signOutOf={status}
    />
  );
}

export function CopyReplaced({ status, count }: { status: SyncStatus; count: number }) {
  const router = useRouter();
  const { data: copy } = useCopyCheck(true);
  const records = recordText(count);
  if (copy === undefined) {
    return (
      <StatePage
        picture="stopped"
        title={t('sync.copyReplaced')}
        text={t('sync.copyReplacedText')}
        signOutOf={status}
      />
    );
  }
  if (copy === 'locked') {
    return (
      <StatePage
        picture="attention"
        title={t('sync.restarted')}
        text={t('sync.restartedText', { records })}
        infos={[t('sync.restartedInfo'), t('sync.restartedInfoOther')]}
        action={{
          label: t('sync.openAccountRecords'),
          onPress: () => router.navigate('/account/sync/open'),
        }}
        signOutOf={status}
      />
    );
  }
  return (
    <StatePage
      picture="stopped"
      title={t('sync.stopped')}
      text={t('sync.stoppedByOther', { records })}
      action={{
        label: t('sync.turnOnAgain'),
        onPress: () => router.replace('/account/sync/start'),
      }}
      signOutOf={status}
    >
      <SyncCard lastSyncAt={status.lastSyncAt} label={t('sync.onPhone')} value={records} />
    </StatePage>
  );
}

export function SyncHeld({ status, isUpdate }: { status: SyncStatus; isUpdate: boolean }) {
  return (
    <StatePage
      picture={isUpdate ? 'attention' : 'stopped'}
      title={t(isUpdate ? 'sync.updateNeeded' : 'sync.listProblem')}
      text={t(isUpdate ? 'sync.updateText' : 'sync.listProblemText')}
      infos={[t(isUpdate ? 'sync.updateInfo' : 'sync.listProblemInfo')]}
      laterLabel={t('account.home')}
      signOutOf={status}
    >
      <SyncCard lastSyncAt={status.lastSyncAt} value={changeText(status.unsentCount)} />
    </StatePage>
  );
}
