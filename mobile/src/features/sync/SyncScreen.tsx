import { Redirect } from 'expo-router';
import { AccountPage } from '@/components/AccountPage';
import { useCopyCheck } from '@/hooks/queries/useSyncState';
import { useBack } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { ActiveSync } from './ActiveSync';
import { FailurePage } from './FailurePage';
import { LockedPage } from './LockedPage';
import { CodeMissing, CopyReplaced, StoppedHere, SyncHeld } from './StatePages';
import { SyncGate, type SyncView } from './SyncGate';

export function SyncScreen() {
  return <SyncGate>{(view) => <StateOf {...view} />}</SyncGate>;
}

function StateOf({ status, count }: SyncView) {
  switch (status.state) {
    case 'signed_out':
      return <Redirect href="/account/sign-in" />;
    case 'sign_in_again':
    case 'phone_removed':
      return <Redirect href="/account" />;
    case 'not_started':
      return <CheckingCopy />;
    case 'code_not_stored':
      return <CodeMissing status={status} count={count} />;
    case 'locked':
      return <LockedPage />;
    case 'join_question':
      return <Redirect href="/account/sync/opened" />;
    case 'active':
      return <ActiveSync status={status} count={count} />;
    case 'stopped':
      return <StoppedHere status={status} count={count} />;
    case 'copy_replaced':
      return <CopyReplaced status={status} count={count} />;
    case 'update_needed':
    case 'list_problem':
      return <SyncHeld status={status} isUpdate={status.state === 'update_needed'} />;
  }
}

function CheckingCopy() {
  const goBack = useBack();
  const { data: copy, error, isFetching, refetch } = useCopyCheck(true);
  if (copy === 'no_copy') return <Redirect href="/account/sync/start" />;
  if (copy === 'locked') return <LockedPage />;
  if (error) {
    return (
      <FailurePage
        header={t('sync.title')}
        error={error}
        title={t('sync.checkFailed')}
        effect={t('sync.checkFailedEffect')}
        isBusy={isFetching}
        onRetry={() => void refetch()}
        onBack={goBack}
      />
    );
  }
  return (
    <AccountPage
      header={t('sync.title')}
      onBack={goBack}
      picture="syncing"
      title={t('sync.checking')}
      text={t('sync.checkingText')}
    />
  );
}
