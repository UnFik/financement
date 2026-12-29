import { useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { useAccount, useSignIn } from '@/hooks/queries/useAccount';
import { useWait } from '@/hooks/useWait';
import { t } from '@/i18n';
import { margin } from '@/theme';
import {
  checkEmail,
  codeOf,
  emailProblemOf,
  pageProblemOf,
  passwordProblemOf,
  waitSecondsOf,
} from './accountErrors';
import { AccountField } from '@/components/AccountField';
import { AccountPage } from '@/components/AccountPage';
import { BankNotice } from '@/components/InfoCard';
import { useBack } from '@/hooks/useLeaveAccount';
import { WaitPage } from '@/components/WaitPage';

export function SignInScreen() {
  const router = useRouter();
  const goBack = useBack();
  const { data: account } = useAccount();
  const { wait, start } = useWait();
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const [typedEmail, setTypedEmail] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<Error | null>(null);
  const [isEmpty, setIsEmpty] = useState(false);
  const signIn = useSignIn();
  const lastEmail = account?.endReason === 'account_deleted' ? '' : (account?.email ?? '');
  const email = typedEmail ?? lastEmail;

  const clear = () => {
    setEmailError(null);
    setIsEmpty(false);
    if (!signIn.isPending) signIn.reset();
  };
  const send = () => {
    const found = checkEmail(email);
    setEmailError(found);
    setIsEmpty(password === '');
    if (found || password === '') return;
    signIn.send(
      { email: email.trim(), password },
      {
        onSuccess: () => router.dismissTo('/account'),
        onError: (error) => {
          const seconds = waitSecondsOf(error);
          if (codeOf(error) === 'too_many_passwords' && seconds) start(seconds);
        },
      },
    );
  };

  if (wait) {
    return (
      <WaitPage
        header={t('account.signIn')}
        wait={wait}
        buttonLabel={t('account.signIn')}
        onBack={goBack}
      />
    );
  }

  const pageProblem = pageProblemOf(signIn.error, null);
  const emptyProblem = isEmpty ? { error: t('account.passwordEmpty') } : null;
  return (
    <AccountPage
      header={t('account.signIn')}
      onBack={goBack}
      picture="signIn"
      title={t('account.signInTitle')}
      text={t('account.signInText')}
      problem={emailError ?? signIn.error ?? (isEmpty ? { mark: 'problem' } : null)}
      footer={
        <>
          <Button label={t('account.signIn')} isBusy={signIn.isPending} onPress={send} />
          <Button
            label={t('account.toMakeAccount')}
            variant="text"
            onPress={() => router.replace('/account/new')}
          />
        </>
      }
    >
      <AccountField
        kind="email"
        label={t('account.email')}
        value={email}
        problem={emailProblemOf(emailError) ?? emailProblemOf(signIn.error)}
        isDisabled={signIn.isPending}
        returnKeyType="next"
        onSubmitEditing={() => passwordInput.current?.focus()}
        onChange={(value) => {
          setTypedEmail(value);
          clear();
        }}
      />
      <View>
        <AccountField
          ref={passwordInput}
          kind="password"
          label={t('account.password')}
          value={password}
          problem={emptyProblem ?? passwordProblemOf(signIn.error)}
          isDisabled={signIn.isPending}
          returnKeyType="done"
          onSubmitEditing={send}
          onChange={(value) => {
            setPassword(value);
            clear();
          }}
        />
        <View style={styles.forgot}>
          <Button
            label={t('account.forgot')}
            variant="text"
            isCompact
            onPress={() => router.navigate('/account/forgot-password')}
          />
        </View>
      </View>
      <BankNotice />
      {pageProblem && <Notice kind="error" text={pageProblem} />}
    </AccountPage>
  );
}

const styles = StyleSheet.create({
  forgot: { alignItems: 'flex-end', paddingHorizontal: margin.button },
});
