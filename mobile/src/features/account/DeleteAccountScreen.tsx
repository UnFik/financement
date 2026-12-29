import { usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { ChoiceRow, type Choice } from '@/components/ChoiceSheet';
import { Notice } from '@/components/Notice';
import type { Account, DeletionChoice } from '@/data/server/accountRepository';
import { ServerError } from '@/data/server/serverError';
import { useCheckPasswordForDeletion, useRecordCount } from '@/hooks/queries/useAccount';
import { useDeleteAccount } from '@/hooks/queries/useDeleteAccount';
import { useWait } from '@/hooks/useWait';
import { t } from '@/i18n';
import { codeOf, pageProblemOf, passwordProblemOf, waitSecondsOf } from './accountErrors';
import { AccountField } from '@/components/AccountField';
import { AccountPage } from '@/components/AccountPage';
import { InfoCard } from '@/components/InfoCard';
import { recordText, recordTextInside } from '@/components/recordText';
import { SessionGate } from './SessionGate';
import { useBack } from '@/hooks/useLeaveAccount';
import { WaitPage } from '@/components/WaitPage';

const steps = ['about', 'choice', 'password', 'confirm'] as const;
type Step = (typeof steps)[number];

export function DeleteAccountScreen() {
  return <SessionGate>{(account) => <Deletion account={account} />}</SessionGate>;
}

const choices = (): readonly Choice<DeletionChoice>[] => [
  {
    value: 'keep',
    title: t('account.deleteKeep'),
    detail: t('account.deleteKeepText'),
    icon: 'phone',
    tone: 'mint',
  },
  {
    value: 'delete',
    title: t('account.deleteRemove'),
    detail: t('account.deleteRemoveText'),
    icon: 'delete',
    tone: 'rose',
  },
];

function Deletion({ account }: { account: Account }) {
  const router = useRouter();
  const goBack = useBack();
  const { data: count, error: countError } = useRecordCount();
  const { wait, start } = useWait();
  const [step, setStep] = useState<Step>('about');
  const [choice, setChoice] = useState<DeletionChoice | null>(null);
  const [isChoiceMissing, setIsChoiceMissing] = useState(false);
  const [password, setPassword] = useState('');
  const [isPasswordEmpty, setIsPasswordEmpty] = useState(false);
  const [permission, setPermission] = useState('');
  const [isLeaving, setIsLeaving] = useState(false);
  const check = useCheckPasswordForDeletion();
  const deletion = useDeleteAccount();

  const isBusy = check.isPending || deletion.isPending;
  const goOneStepBack = () => {
    if (isBusy) return;
    if (step === 'about') return goBack();
    deletion.reset();
    check.reset();
    setIsPasswordEmpty(false);
    setStep(steps[steps.indexOf(step) - 1] ?? 'about');
  };
  const allowLeave = usePreventRemove(!isLeaving && (step !== 'about' || isBusy), goOneStepBack);
  const cancel = () => {
    setIsLeaving(true);
    allowLeave();
    router.dismissTo('/account/data');
  };

  if (countError) throw countError;
  if (count === undefined) return null;
  if (wait && step === 'password') {
    return (
      <WaitPage
        header={t('account.deleteHeader')}
        wait={wait}
        buttonLabel={t('account.deleteNext')}
        onBack={goOneStepBack}
      />
    );
  }

  const cancelButton = (
    <Button label={t('common.cancel')} variant="text" isDisabled={isBusy} onPress={cancel} />
  );

  if (step === 'about') {
    return (
      <AccountPage
        header={t('account.deleteHeader')}
        onBack={goBack}
        title={t('account.deleteTitle')}
        text={t('account.deleteText')}
        footer={
          <>
            <Button label={t('account.deleteNext')} onPress={() => setStep('choice')} />
            {cancelButton}
          </>
        }
      >
        <InfoCard
          icon="close"
          tone="alert"
          title={t('account.deleteServer')}
          text={t('account.deleteServerText')}
        />
        <InfoCard
          icon="warning"
          tone="late"
          title={t('account.deleteLocal')}
          text={t('account.deleteLocalText')}
        />
        <InfoCard
          icon="check"
          tone="positive"
          title={t('account.deleteOtherPhones')}
          text={t('account.deleteOtherPhonesText')}
        />
        <InfoCard text={t('account.deleteBackup')} />
      </AccountPage>
    );
  }

  if (step === 'choice') {
    return (
      <AccountPage
        header={t('account.deleteHeader')}
        onBack={goOneStepBack}
        title={t('account.deleteChoice')}
        text={t('account.deleteChoiceText', { records: recordTextInside(count) })}
        problem={isChoiceMissing ? { mark: 'problem' } : null}
        footer={
          <>
            <Button
              label={t('account.deleteNext')}
              onPress={() => {
                setIsChoiceMissing(choice === null);
                if (choice) setStep('password');
              }}
            />
            {cancelButton}
          </>
        }
      >
        <View accessibilityRole="radiogroup" accessibilityLabel={t('account.deleteChoice')}>
          {choices().map((option) => (
            <ChoiceRow
              key={option.value}
              choice={option}
              isSelected={option.value === choice}
              onPress={() => {
                setChoice(option.value);
                setIsChoiceMissing(false);
              }}
            />
          ))}
        </View>
        {isChoiceMissing && <Notice kind="error" text={t('account.deleteChoiceMissing')} />}
      </AccountPage>
    );
  }

  if (step === 'password' || choice === null) {
    const send = () => {
      setIsPasswordEmpty(password === '');
      if (password === '') return;
      deletion.reset();
      check.send(password, {
        onSuccess: (newPermission) => {
          setPermission(newPermission);
          setPassword('');
          setStep('confirm');
        },
        onError: (error) => {
          const seconds = waitSecondsOf(error);
          if (codeOf(error) === 'too_many_passwords' && seconds) {
            setPassword('');
            start(seconds);
          }
        },
      });
    };
    const problem = pageProblemOf(check.error ?? deletion.error, null);
    return (
      <AccountPage
        header={t('account.deleteHeader')}
        onBack={goOneStepBack}
        title={t('account.deletePassword')}
        text={t(
          choice === 'delete' ? 'account.deletePasswordTextAll' : 'account.deletePasswordText',
        )}
        problem={check.error ?? deletion.error ?? (isPasswordEmpty ? { mark: 'problem' } : null)}
        footer={
          <>
            <Button label={t('account.deleteNext')} isBusy={check.isPending} onPress={send} />
            {cancelButton}
          </>
        }
      >
        <AccountField
          kind="password"
          label={t('account.deletePasswordField')}
          value={password}
          problem={
            isPasswordEmpty ? { error: t('account.passwordEmpty') } : passwordProblemOf(check.error)
          }
          isDisabled={check.isPending}
          returnKeyType="done"
          onSubmitEditing={send}
          onChange={(value) => {
            setPassword(value);
            setIsPasswordEmpty(false);
            if (!check.isPending) check.reset();
          }}
        />
        {problem && <Notice kind="error" text={problem} />}
      </AccountPage>
    );
  }

  const confirm = () =>
    deletion.send(
      { permission, choice },
      {
        onError: (error) => {
          if (codeOf(error) === 'permission_refused') setStep('password');
        },
      },
    );
  if (deletion.error && codeOf(deletion.error) !== 'permission_refused') {
    const isUncertain = !(deletion.error instanceof ServerError) || deletion.error.isUncertain;
    const isUnknown =
      isUncertain && (account.deletionChoice !== null || !(deletion.error instanceof ServerError));
    return (
      <AccountPage
        header={t('account.deleteHeader')}
        onBack={goOneStepBack}
        picture={isUnknown ? 'noAnswer' : 'offline'}
        title={t(isUnknown ? 'account.deleteUnknown' : 'account.deleteNothing')}
        text={t(
          isUnknown
            ? 'account.deleteUnknownText'
            : isUncertain
              ? 'account.deleteNothingOffline'
              : 'account.deleteNothingRefused',
        )}
        footer={
          <>
            <Button label={t('common.retry')} onPress={confirm} />
            <Button
              label={t(isUnknown ? 'account.later' : 'common.cancel')}
              variant="text"
              onPress={cancel}
            />
          </>
        }
      />
    );
  }

  const isKept = choice === 'keep';
  const records = recordText(count);
  return (
    <AccountPage
      header={t('account.deleteConfirmHeader')}
      onBack={goOneStepBack}
      picture="deleted"
      title={t('account.deleteConfirm', { email: account.email })}
      text={t('account.deleteConfirmText')}
      footer={
        <>
          <Button
            label={t('account.deleteConfirmButton')}
            variant="danger"
            isBusy={deletion.isPending}
            onPress={confirm}
          />
          {cancelButton}
        </>
      }
    >
      <InfoCard
        icon={isKept ? 'check' : 'close'}
        tone={isKept ? 'positive' : 'alert'}
        title={t(isKept ? 'account.deleteKept' : 'account.deleteRemoved', { records })}
        text={t(isKept ? 'account.deleteKeptText' : 'account.deleteRemovedText')}
      />
    </AccountPage>
  );
}
