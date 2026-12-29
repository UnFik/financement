import { openURL } from 'expo-linking';
import { useState } from 'react';
import { Platform } from 'react-native';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { t } from '@/i18n';

const MAIL_APP = Platform.OS === 'ios' ? 'message:' : 'mailto:';

export function MailButton() {
  const [hasFailed, setHasFailed] = useState(false);
  const openMail = async () => {
    setHasFailed(false);
    try {
      await openURL(MAIL_APP);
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
