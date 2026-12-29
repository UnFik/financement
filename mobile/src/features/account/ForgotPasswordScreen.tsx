import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { useAccount, useRequestResetLink } from '@/hooks/queries/useAccount';
import { t } from '@/i18n';
import { checkEmail, emailProblemOf, pageProblemOf } from './accountErrors';
import { AccountField } from '@/components/AccountField';
import { AccountPage } from '@/components/AccountPage';
import { InfoCard } from '@/components/InfoCard';
import { MailButton } from './MailButton';
import { useBack } from '@/hooks/useLeaveAccount';

export function ForgotPasswordScreen() {
  const router = useRouter();
  const goBack = useBack();
  const { data: account } = useAccount();
  const [typedEmail, setTypedEmail] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<Error | null>(null);
  const link = useRequestResetLink();
  const lastEmail = account?.endReason === 'account_deleted' ? '' : (account?.email ?? '');
  const email = typedEmail ?? lastEmail;

  if (link.isSuccess) {
    return (
      <AccountPage
        header={t('account.forgot')}
        onBack={goBack}
        picture="mail"
        title={t('account.mailSent')}
        text={t('account.mailSentText', { email: email.trim() })}
        footer={
          <>
            <MailButton />
            <Button
              label={t('account.forgotToSignIn')}
              variant="text"
              onPress={() => router.dismissTo('/account/sign-in')}
            />
          </>
        }
      >
        <InfoCard icon="clock" tone="late" text={t('account.mailSentHelp')} />
        <InfoCard text={t('account.forgotNotice')} />
      </AccountPage>
    );
  }

  const send = () => {
    const found = checkEmail(email);
    setEmailError(found);
    if (!found) link.send(email.trim());
  };
  const problem = pageProblemOf(link.error, null);
  return (
    <AccountPage
      header={t('account.forgot')}
      onBack={goBack}
      picture="mail"
      title={t('account.forgot')}
      text={t('account.forgotText')}
      problem={emailError ?? link.error}
      footer={
        <>
          <Button label={t('account.forgotSend')} isBusy={link.isPending} onPress={send} />
          <Button
            label={t('account.forgotToSignIn')}
            variant="text"
            onPress={() => router.dismissTo('/account/sign-in')}
          />
        </>
      }
    >
      <AccountField
        kind="email"
        label={t('account.email')}
        value={email}
        problem={emailProblemOf(emailError) ?? emailProblemOf(link.error)}
        isDisabled={link.isPending}
        returnKeyType="send"
        onSubmitEditing={send}
        onChange={(value) => {
          setTypedEmail(value);
          setEmailError(null);
          if (!link.isPending) link.reset();
        }}
      />
      {problem && <Notice kind="error" text={problem} />}
      <InfoCard text={t('account.forgotNotice')} />
    </AccountPage>
  );
}
