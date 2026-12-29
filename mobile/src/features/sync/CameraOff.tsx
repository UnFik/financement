import { useState } from 'react';
import { Linking } from 'react-native';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { t } from '@/i18n';

export function CameraOff({ onBack }: { onBack: () => void }) {
  const [isFailed, setIsFailed] = useState(false);
  const openSettings = () => {
    setIsFailed(false);
    Linking.openSettings().catch(() => setIsFailed(true));
  };
  return (
    <AccountPage
      header={t('syncPhones.connect')}
      onBack={onBack}
      picture="camera"
      title={t('syncPhones.camera')}
      text={t('syncPhones.cameraText')}
      footer={
        <>
          <Button label={t('syncPhones.cameraSettings')} onPress={openSettings} />
          <Button label={t('common.back')} variant="text" onPress={onBack} />
        </>
      }
    >
      {isFailed && <Notice kind="error" text={t('syncPhones.cameraSettingsFailed')} />}
    </AccountPage>
  );
}
