import { usePreventRemove } from 'expo-router';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { Notice } from '@/components/Notice';
import { PairCard } from '@/components/PairCard';
import { useDeleteAndSignOut } from '@/hooks/queries/useDeleteAndSignOut';
import { useBack, useLeaveAccount } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { SyncGate, type SyncView } from './SyncGate';

export function SignOutScreen() {
  return <SyncGate>{(view) => <Deletion {...view} />}</SyncGate>;
}

function Deletion({ status: { state, unsentCount } }: SyncView) {
  const goBack = useBack();
  const leaveAccount = useLeaveAccount();
  const signOut = useDeleteAndSignOut();
  const hasCopy = state === 'active';
  const allowLeave = usePreventRemove(signOut.isPending, () => undefined);
  const deleteAll = () =>
    signOut.send(() => {
      allowLeave();
      leaveAccount();
    });

  if (signOut.isPending) {
    return (
      <AccountPage
        header={t('sync.signOutDeleteHeader')}
        picture="erase"
        title={t('sync.signOutBusy')}
        text={t('sync.signOutBusyText')}
        footer={<Button label={t('sync.signOutDelete')} variant="danger" isBusy onPress={goBack} />}
      />
    );
  }
  return (
    <AccountPage
      header={t('sync.signOutDeleteHeader')}
      onBack={goBack}
      picture="erase"
      title={t('sync.signOutDeleteQuestion')}
      text={t(
        !hasCopy
          ? 'sync.signOutDeleteTextNoCopy'
          : unsentCount > 0
            ? 'sync.signOutDeleteText'
            : 'sync.signOutDeleteTextSent',
      )}
      problem={signOut.error}
      footer={
        <>
          <Button label={t('sync.signOutDelete')} variant="danger" onPress={deleteAll} />
          <Button label={t('common.cancel')} variant="second" onPress={goBack} />
        </>
      }
    >
      {signOut.error && <Notice kind="error" text={t('sync.signOutFailed')} />}
      {hasCopy && unsentCount === 0 ? (
        <PairCard
          values={[
            { label: t('sync.onPhone'), value: t('sync.signOutErasedHere') },
            { label: t('sync.signOutInAccount'), value: t('sync.stopKept') },
          ]}
        />
      ) : (
        <InfoCard
          icon="close"
          tone="alert"
          title={t('sync.signOutErased')}
          titleColor="alert"
          text={t('sync.signOutErasedText')}
        />
      )}
      {hasCopy && unsentCount > 0 && (
        <InfoCard
          icon="attention"
          tone="late"
          title={t('sync.signOutLost')}
          titleColor="late"
          text={t('sync.signOutLostText', { count: unsentCount })}
        />
      )}
    </AccountPage>
  );
}
