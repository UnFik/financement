import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { TextField } from '@/components/TextField';
import { hasCode } from '@/data/sync/syncRequest';
import { useOpenWithCode } from '@/hooks/queries/useSyncState';
import { useSync } from '@/hooks/SyncProvider';
import { useBack } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { FailurePage } from './FailurePage';
import { OpenGate } from './OpenGate';
import { causePicture, useCause } from './syncErrors';

export function OpenByCodeScreen() {
  return (
    <OpenGate>
      <OpenByCode />
    </OpenGate>
  );
}

function OpenByCode() {
  const router = useRouter();
  const goBack = useBack();
  const { syncNow } = useSync();
  const causeOf = useCause();
  const [text, setText] = useState('');
  const open = useOpenWithCode();
  const isWrong = hasCode(open.error, 'code_not_correct');
  const isEmpty = text.trim() === '';

  const send = () => {
    if (!isEmpty) open.send(text, { onSuccess: () => void syncNow() });
  };
  if (open.error && !isWrong) {
    const cause = causeOf(open.error);
    if (cause !== 'offline' && cause !== 'noAnswer') {
      return (
        <FailurePage
          header={t('sync.codeHeader')}
          error={open.error}
          title={t('sync.openFailed')}
          effect={t('sync.openFailedEffect')}
          onRetry={open.reset}
          onBack={open.reset}
        />
      );
    }
    const isOffline = cause === 'offline';
    return (
      <AccountPage
        header={t('sync.lockedHeader')}
        onBack={open.reset}
        picture={isOffline ? 'locked' : causePicture(cause)}
        title={t(isOffline ? 'sync.openNeedsInternet' : 'sync.activeServer')}
        text={t(isOffline ? 'sync.openNeedsInternetText' : 'sync.openNoAnswerText')}
        footer={
          <>
            <Button label={t('common.retry')} onPress={send} />
            <Button label={t('common.back')} variant="text" onPress={open.reset} />
          </>
        }
      >
        <InfoCard text={t('sync.openFailedInfo')} />
      </AccountPage>
    );
  }
  return (
    <AccountPage
      header={t('sync.codeHeader')}
      onBack={goBack}
      title={t('sync.lockedCode')}
      text={t('sync.openCodeText')}
      problem={open.error}
      footer={
        <>
          <Button
            label={t('sync.lockedQr')}
            variant="text"
            isDisabled={open.isPending}
            onPress={() => router.replace('/account/sync/open/qr')}
          />
          <Button
            label={t('sync.openCodeButton')}
            isBusy={open.isPending}
            isDisabled={isEmpty}
            onPress={send}
          />
        </>
      }
    >
      <TextField
        label={t('sync.codeField')}
        icon="key"
        tone="orange"
        placeholder={t('sync.openCodePlaceholder')}
        multiline
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect={false}
        spellCheck={false}
        editable={!open.isPending}
        error={isWrong ? t('sync.openCodeWrong') : undefined}
        value={text}
        onChangeText={(next) => {
          setText(next);
          if (!open.isPending) open.reset();
        }}
      />
    </AccountPage>
  );
}
