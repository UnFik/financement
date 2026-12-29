import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { isToken } from '@/data/server/accountRequests';
import { useCompleteReset, useResetLink } from '@/hooks/queries/useAccount';
import { t } from '@/i18n';
import { checkNewPassword, codeOf, pageProblemOf, passwordProblemOf } from './accountErrors';
import { AccountField } from '@/components/AccountField';
import { AccountPage } from '@/components/AccountPage';
import { BankNotice, InfoCard } from '@/components/InfoCard';
import { useBack } from '@/hooks/useLeaveAccount';

export function PasswordResetScreen() {
  const { '#': token } = useLocalSearchParams<{ '#'?: string }>();
  return isToken(token) ? <Reset key={token} token={token} /> : <InvalidLink />;
}

function InvalidLink() {
  const router = useRouter();
  const goBack = useBack();
  return (
    <AccountPage
      header={t('account.resetHeader')}
      onBack={goBack}
      picture="link"
      title={t('account.linkInvalid')}
      text={t('account.linkInvalidText')}
      footer={
        <>
          <Button
            label={t('account.linkNew')}
            onPress={() => router.replace('/account/forgot-password')}
          />
          <Button
            label={t('account.forgotToSignIn')}
            variant="text"
            onPress={() => router.replace('/account/sign-in')}
          />
        </>
      }
    />
  );
}

function Reset({ token }: { token: string }) {
  const router = useRouter();
  const goBack = useBack();
  const link = useResetLink(token);
  const reset = useCompleteReset(token);
  const [password, setPassword] = useState('');
  const [inputError, setInputError] = useState<Error | null>(null);

  if (reset.isSuccess) {
    return (
      <AccountPage
        header={t('account.resetHeader')}
        onBack={goBack}
        picture="mailDone"
        title={t('account.resetDone')}
        text={t('account.resetDoneText')}
        footer={
          <Button label={t('account.signIn')} onPress={() => router.replace('/account/sign-in')} />
        }
      >
        <InfoCard text={t('account.resetDoneNotice')} />
      </AccountPage>
    );
  }
  if ([link.error, reset.error].some((error) => codeOf(error) === 'link_not_valid')) {
    return <InvalidLink />;
  }
  if (link.error) {
    return (
      <AccountPage
        header={t('account.resetHeader')}
        onBack={goBack}
        picture="offline"
        title={t('account.linkUnchecked')}
        text={pageProblemOf(link.error, null) ?? undefined}
        footer={
          <Button
            label={t('common.retry')}
            isBusy={link.isFetching}
            onPress={() => void link.refetch()}
          />
        }
      />
    );
  }

  const save = () => {
    const found = checkNewPassword(password);
    setInputError(found);
    if (!found) reset.send(password);
  };
  const problem = pageProblemOf(reset.error, null);
  return (
    <AccountPage
      header={t('account.resetHeader')}
      onBack={goBack}
      title={t('account.resetTitle')}
      problem={inputError ?? reset.error}
      footer={
        <Button
          label={t('account.resetSave')}
          isBusy={link.isPending || reset.isPending}
          onPress={save}
        />
      }
    >
      <AccountField
        kind="newPassword"
        label={t('account.resetField')}
        value={password}
        help={t('account.passwordHelp')}
        problem={passwordProblemOf(inputError) ?? passwordProblemOf(reset.error)}
        isDisabled={link.isPending || reset.isPending}
        returnKeyType="done"
        onSubmitEditing={save}
        onChange={(value) => {
          setPassword(value);
          setInputError(null);
          if (!reset.isPending) reset.reset();
        }}
      />
      {problem && <Notice kind="error" text={problem} />}
      <InfoCard text={t('account.forgotNotice')} />
      <BankNotice />
    </AccountPage>
  );
}
