import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { TextInput } from 'react-native';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { useMakeAccount } from '@/hooks/queries/useAccount';
import { useWait } from '@/hooks/useWait';
import { t } from '@/i18n';
import {
  checkEmail,
  checkNewPassword,
  codeOf,
  emailProblemOf,
  pageProblemOf,
  passwordProblemOf,
  waitSecondsOf,
} from './accountErrors';
import { AccountField } from '@/components/AccountField';
import { AccountPage } from '@/components/AccountPage';
import { BankNotice } from '@/components/InfoCard';
import { useClock } from '@/hooks/useClock';
import { useBack, useLeaveAccount } from '@/hooks/useLeaveAccount';

export function NewAccountScreen() {
  const router = useRouter();
  const goBack = useBack();
  const leave = useLeaveAccount();
  const clock = useClock();
  const { wait, start } = useWait();
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inputErrors, setInputErrors] = useState<readonly (Error | null)[]>([]);
  const account = useMakeAccount();

  const errors = [...inputErrors, account.error];
  const emailProblem = errors.map(emailProblemOf).find(Boolean);
  const passwordProblem = errors.map(passwordProblemOf).find(Boolean);
  const hasAccount = codeOf(account.error) === 'email_has_account';
  const pageProblem = pageProblemOf(account.error, wait && clock(wait.until));

  const clear = () => {
    setInputErrors([]);
    if (!account.isPending) account.reset();
  };
  const save = () => {
    const found = [checkEmail(email), checkNewPassword(password)];
    setInputErrors(found);
    if (found.some(Boolean)) return;
    account.send(
      { email: email.trim(), password },
      {
        onSuccess: () => router.dismissTo('/account'),
        onError: (error) => {
          const seconds = waitSecondsOf(error);
          if (seconds) start(seconds);
        },
      },
    );
  };

  return (
    <AccountPage
      header={t('account.makeAccount')}
      onBack={goBack}
      picture="accounts"
      title={t('account.makeTitle')}
      text={t('account.makeText')}
      problem={errors.find(Boolean)}
      footer={
        <>
          <Button label={t('account.makeAccount')} isBusy={account.isPending} onPress={save} />
          <Button label={t('account.withoutAccount')} variant="text" onPress={leave} />
        </>
      }
    >
      <AccountField
        kind="email"
        label={t('account.email')}
        value={email}
        problem={emailProblem}
        isDisabled={account.isPending}
        returnKeyType="next"
        onSubmitEditing={() => passwordInput.current?.focus()}
        onChange={(value) => {
          setEmail(value);
          clear();
        }}
      />
      {hasAccount && (
        <Notice
          kind="error"
          title={t('account.emailHasAccount')}
          text={t('account.emailHasAccountText')}
          action={{
            label: t('account.signIn'),
            onPress: () => router.replace('/account/sign-in'),
          }}
        />
      )}
      <AccountField
        ref={passwordInput}
        kind="newPassword"
        label={t('account.password')}
        value={password}
        help={t('account.passwordHelp')}
        problem={passwordProblem}
        isDisabled={account.isPending}
        returnKeyType="done"
        onSubmitEditing={save}
        onChange={(value) => {
          setPassword(value);
          clear();
        }}
      />
      <BankNotice />
      {pageProblem && !hasAccount && <Notice kind="error" text={pageProblem} />}
    </AccountPage>
  );
}
