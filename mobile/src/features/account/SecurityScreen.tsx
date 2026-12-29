import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { useSignOutEverywhere } from '@/hooks/queries/useAccount';
import { t } from '@/i18n';
import { pageProblemOf } from './accountErrors';
import { AccountPage } from '@/components/AccountPage';
import { RowGroup } from '@/components/RowGroup';
import { SessionGate } from './SessionGate';
import { useBack } from '@/hooks/useLeaveAccount';

export function SecurityScreen() {
  return <SessionGate>{() => <Security />}</SessionGate>;
}

function Security() {
  const router = useRouter();
  const goBack = useBack();
  const signOut = useSignOutEverywhere();
  const [isAsking, setIsAsking] = useState(false);
  const problem = pageProblemOf(signOut.error, null);
  return (
    <AccountPage
      header={t('account.securityTitle')}
      onBack={goBack}
      problem={isAsking ? null : signOut.error}
    >
      {problem && !isAsking && <Notice kind="error" text={problem} />}
      <RowGroup title={t('account.securityAccount')}>
        <ListRow
          title={t('account.signOutEverywhere')}
          detail={t('account.signOutEverywhereDetail')}
          icon="signOut"
          tone="orange"
          hasArrow
          onPress={() => {
            signOut.reset();
            setIsAsking(true);
          }}
        />
      </RowGroup>
      <RowGroup title={t('account.securityPhone')}>
        <ListRow
          title={t('account.securityLock')}
          detail={t('settings.laterStage')}
          icon="lock"
          tone="lilac"
          hasArrow
          onPress={() => router.navigate('/account/later/security')}
        />
      </RowGroup>
      <ConfirmSheet
        isOpen={isAsking}
        icon="signOut"
        question={t('account.signOutEverywhereQuestion')}
        effect={t('account.signOutEverywhereText')}
        confirmLabel={t('account.signOutEverywhereButton')}
        cancelLabel={t('common.cancel')}
        isBusy={signOut.isPending}
        onConfirm={() => signOut.send(undefined, { onError: () => setIsAsking(false) })}
        onCancel={() => setIsAsking(false)}
      />
    </AccountPage>
  );
}
