import { startActivityAsync } from 'expo-intent-launcher';
import { openURL } from 'expo-linking';
import { useState } from 'react';
import { Platform } from 'react-native';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { t } from '@/i18n';

const openInbox = (): Promise<unknown> =>
  Platform.OS === 'ios'
    ? openURL('message:')
    : startActivityAsync('android.intent.action.MAIN', {
        category: 'android.intent.category.APP_EMAIL',
      });

export function MailButton() {
  const [hasFailed, setHasFailed] = useState(false);
  const openMail = async () => {
    setHasFailed(false);
    try {
      await openInbox();
    } catch {
      setHasFailed(true);
    }
  };
  return (
    <>
      {hasFailed && <Notice kind="error" text={t('account.mailOpenFailed')} />}
      <Button label={t('account.mailOpen')} onPress={() => void openMail()} />
    </>
  );
}
