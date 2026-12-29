import { useState } from 'react';
import { AccountField } from '@/components/AccountField';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { WaitPage } from '@/components/WaitPage';
import type { PasswordPurpose } from '@/data/sync/listSteps';
import { useCheckPassword } from '@/hooks/queries/useSyncState';
import { useWait } from '@/hooks/useWait';
import { t } from '@/i18n';
import { FailurePage, type FailureTexts } from './FailurePage';
import { waitSecondsOf, wrongPassword } from './syncErrors';

interface PasswordStepProps {
  header: string;
  text: string;
  confirmLabel?: string;
  isDanger?: boolean;
  isBusy?: boolean;
  purpose: PasswordPurpose;
  phoneId?: string;
  wrongHelp: string;
  notice?: string | null;
  failure: FailureTexts;
  onPermission: (permission: string) => void;
  onBack: () => void;
  onCancel?: () => void;
}

export function PasswordStep({
  header,
  text,
  confirmLabel = t('account.deleteNext'),
  isDanger = false,
  isBusy = false,
  purpose,
  phoneId,
  wrongHelp,
  notice,
  failure,
  onPermission,
  onBack,
  onCancel = onBack,
}: PasswordStepProps) {
  const check = useCheckPassword();
  const { wait, start } = useWait();
  const [password, setPassword] = useState('');
  const [isEmpty, setIsEmpty] = useState(false);
  const isWaiting = check.isPending || isBusy;

  const goBack = () => {
    if (!isWaiting) onBack();
  };
  const send = () => {
    setIsEmpty(password === '');
    if (password === '' || isWaiting) return;
    check.send(
      { password, purpose, phoneId },
      {
        onSuccess: (permission) => {
          setPassword('');
          onPermission(permission);
        },
        onError: (error) => {
          const seconds = waitSecondsOf(error);
          if (seconds === null) return;
          setPassword('');
          check.reset();
          start(seconds);
        },
      },
    );
  };

  if (wait) {
    return <WaitPage header={header} wait={wait} buttonLabel={confirmLabel} onBack={goBack} />;
  }
  const wrong = wrongPassword(check.error, wrongHelp);
  if (check.error && !wrong) {
    return (
      <FailurePage
        {...failure}
        header={header}
        error={check.error}
        onRetry={check.reset}
        onBack={onBack}
      />
    );
  }
  return (
    <AccountPage
      header={header}
      onBack={goBack}
      title={t('account.deletePassword')}
      text={text}
      problem={check.error ?? (isEmpty ? { mark: 'problem' } : null)}
      footer={
        <>
          <Button
            label={t('common.cancel')}
            variant="text"
            isDisabled={isWaiting}
            onPress={onCancel}
          />
          <Button
            label={confirmLabel}
            variant={isDanger ? 'danger' : 'main'}
            isBusy={isWaiting}
            onPress={send}
          />
        </>
      }
    >
      <AccountField
        kind="password"
        label={t('account.deletePasswordField')}
        value={password}
        problem={isEmpty ? { error: t('account.passwordEmpty') } : wrong}
        isDisabled={isWaiting}
        returnKeyType="done"
        onSubmitEditing={send}
        onChange={(value) => {
          setPassword(value);
          setIsEmpty(false);
          if (!check.isPending) check.reset();
        }}
      />
      {notice && <Notice kind="info" text={notice} />}
    </AccountPage>
  );
}
