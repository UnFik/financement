import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { t } from '@/i18n';
import { WelcomePicture } from './introductionPictures';
import { IntroductionPoint } from './IntroductionPoint';
import { IntroductionStep } from './IntroductionStep';

export function WelcomeScreen() {
  const router = useRouter();
  return (
    <IntroductionStep
      step={1}
      title={t('onboarding.welcomeTitle')}
      picture={<WelcomePicture />}
      footer={
        <>
          <Button
            label={t('onboarding.start')}
            onPress={() => router.navigate('/onboarding/privacy')}
          />
          <Button
            label={t('onboarding.account')}
            variant="text"
            onPress={() => router.navigate('/onboarding/later/account')}
          />
        </>
      }
    >
      <IntroductionPoint glyph="fast" text={t('onboarding.pointFast')} />
      <IntroductionPoint glyph="plan" text={t('onboarding.pointPlan')} />
      <IntroductionPoint glyph="offline" text={t('onboarding.pointOffline')} />
    </IntroductionStep>
  );
}
