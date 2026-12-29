import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import type { Account } from '@/data/server/accountRepository';
import { t } from '@/i18n';
import { AccountPage } from '@/components/AccountPage';
import { InfoCard } from '@/components/InfoCard';
import { useBack, useLeaveAccount } from '@/hooks/useLeaveAccount';

type EndReason = Exclude<Account['endReason'], 'account_deleted' | null>;

const reasons = {
  password_changed: 'account.endedPassword',
  phone_removed: 'account.endedPhone',
  session_ended: 'account.endedOther',
  signed_out_everywhere: 'account.endedEverywhere',
} as const satisfies Record<EndReason, string>;

export function EndedSession({ reason }: { reason: EndReason }) {
  const router = useRouter();
  const goBack = useBack();
  const leave = useLeaveAccount();
  return (
    <AccountPage
      header={t('account.endedHeader')}
      onBack={goBack}
      picture="signedOut"
      title={t('account.endedTitle')}
      text={t(reasons[reason])}
      footer={
        <>
          <Button label={t('account.signIn')} onPress={() => router.navigate('/account/sign-in')} />
          <Button label={t('account.endedSkip')} variant="text" onPress={leave} />
        </>
      }
    >
      <InfoCard text={t('account.endedNotice')} />
    </AccountPage>
  );
}
