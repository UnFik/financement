import { useState } from 'react';
import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { useOpenCodeCheck } from '@/hooks/queries/useNewCode';
import { useBack } from '@/hooks/useLeaveAccount';
import { t } from '@/i18n';
import { ActiveGate } from './ActiveGate';
import { CodeEnd } from './CodeEnd';
import { NewCodeSteps, type StepsEnd } from './NewCodeSteps';

export function NewCodeScreen() {
  return <ActiveGate>{() => <NewCode />}</ActiveGate>;
}

function NewCode() {
  const goBack = useBack();
  const check = useOpenCodeCheck();
  const [step, setStep] = useState<'about' | 'steps' | StepsEnd>('about');
  const [isChecked, setIsChecked] = useState(false);
  const go = (next: typeof step) => {
    setIsChecked(true);
    setStep(next);
  };
  const open = check.error ? 'unsure' : check.data;

  if (!isChecked && open === undefined) {
    return (
      <AccountPage
        header={t('sync.codeHeader')}
        onBack={goBack}
        picture="syncing"
        title={t('syncPhones.checkCode')}
        text={t('syncPhones.checkCodeText')}
      />
    );
  }
  if (step === 'steps') {
    return <NewCodeSteps phone={null} onEnd={go} onLeave={() => go('about')} />;
  }
  const end = step === 'about' && !isChecked && open !== 'no_question' ? open : step;
  if (end && end !== 'about') {
    return (
      <CodeEnd end={end} phone={null} onEnd={go} onRetry={() => go('steps')} onLeave={goBack} />
    );
  }
  return (
    <AccountPage
      header={t('sync.codeHeader')}
      onBack={goBack}
      picture="code"
      title={t('sync.codeHeader')}
      text={t('syncPhones.codeAbout')}
      footer={<Button label={t('syncPhones.codeMake')} onPress={() => go('steps')} />}
    >
      <InfoCard text={t('syncPhones.codeAboutInfo')} />
    </AccountPage>
  );
}
