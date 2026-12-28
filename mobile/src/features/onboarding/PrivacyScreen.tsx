import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { t } from '@/i18n';
import { PrivacyPicture } from './introductionPictures';
import { IntroductionPoint } from './IntroductionPoint';
import { IntroductionStep } from './IntroductionStep';

export function PrivacyScreen() {
  const router = useRouter();
  return (
    <IntroductionStep
      step={2}
      title={t('onboarding.privacyTitle')}
      picture={<PrivacyPicture />}
      footer={
        <>
          <Button
            label={t('onboarding.next')}
            onPress={() => router.navigate('/onboarding/wallet')}
          />
          <Button
            label={t('onboarding.aboutData')}
            variant="text"
            onPress={() => router.navigate('/onboarding/later/dataInfo')}
          />
        </>
      }
    >
      <IntroductionPoint glyph="noAccount" text={t('onboarding.pointNoAccount')} />
      <IntroductionPoint glyph="private" text={t('onboarding.pointPrivate')} />
      <Notice kind="warning" text={t('onboarding.dataWarning')} />
    </IntroductionStep>
  );
}
