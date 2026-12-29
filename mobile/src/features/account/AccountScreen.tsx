import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { useSendProofLink } from '@/hooks/queries/useAccount';
import { useWait } from '@/hooks/useWait';
import { t } from '@/i18n';
import { codeOf, pageProblemOf, waitSecondsOf } from './accountErrors';
import { AccountPage } from '@/components/AccountPage';
import { InfoCard } from '@/components/InfoCard';
import { MailButton } from './MailButton';
import { SessionGate } from './SessionGate';
import { useClock } from '@/hooks/useClock';
import { useBack, useLeaveAccount } from '@/hooks/useLeaveAccount';

export function AccountScreen() {
  return (
    <SessionGate>
      {({ email, isEmailProved }) => (isEmailProved ? <Proved /> : <Proof email={email} />)}
    </SessionGate>
  );
}

function Proof({ email }: { email: string }) {
  const goBack = useBack();
  const leave = useLeaveAccount();
  const clock = useClock();
  const { wait, start } = useWait();
  const link = useSendProofLink();
  const isOffline = codeOf(link.error) === 'no_connection';
  const problem = pageProblemOf(link.error, wait && clock(wait.until));

  const send = () =>
    link.send(undefined, {
      onError: (error) => {
        const seconds = waitSecondsOf(error);
        if (seconds) start(seconds);
      },
    });
  const later = <Button label={t('account.later')} variant="text" onPress={leave} />;

  if (isOffline) {
    return (
      <AccountPage
        header={t('account.proofHeader')}
        onBack={goBack}
        picture="offline"
        title={t('account.proofOffline')}
        text={t('account.proofOfflineText')}
        footer={
          <>
            <Button label={t('account.proofSendAgain')} isBusy={link.isPending} onPress={send} />
            {later}
          </>
        }
      >
        <InfoCard text={t('account.proofOfflineNotice')} />
      </AccountPage>
    );
  }
  return (
    <AccountPage
      header={t('account.proofHeader')}
      onBack={goBack}
      picture="mail"
      title={t('account.proofTitle')}
      text={t('account.proofText', { email })}
      problem={link.error}
      footer={
        <>
          <MailButton />
          <Button
            label={t('account.proofSendAgain')}
            variant="second"
            isBusy={link.isPending}
            onPress={send}
          />
          {later}
        </>
      }
    >
      {link.isSuccess && <Notice kind="success" text={t('account.proofSent')} />}
      {problem && <Notice kind="error" text={problem} />}
      <InfoCard text={t('account.proofNotice')} />
      <InfoCard icon="mail" text={t('account.mailSpam')} />
    </AccountPage>
  );
}

function Proved() {
  const router = useRouter();
  const goBack = useBack();
  const leave = useLeaveAccount();
  return (
    <AccountPage
      header={t('account.proofHeader')}
      onBack={goBack}
      picture="mailDone"
      title={t('account.proved')}
      text={t('account.provedText')}
      footer={
        <>
          <Button label={t('account.toSync')} onPress={() => router.navigate('/account/sync')} />
          <Button label={t('account.later')} variant="text" onPress={leave} />
        </>
      }
    />
  );
}
