import { Button } from '@/components/Button';
import type { Wait } from '@/hooks/useWait';
import { t } from '@/i18n';
import { AccountPage } from './AccountPage';
import { BankNotice, InfoCard } from './InfoCard';
import { useClock } from './useClock';

interface WaitPageProps {
  header: string;
  wait: Wait;
  buttonLabel: string;
  onBack: () => void;
}

export function WaitPage({ header, wait, buttonLabel, onBack }: WaitPageProps) {
  const clock = useClock();
  return (
    <AccountPage
      header={header}
      onBack={onBack}
      picture="wait"
      title={t('account.waitTitle', { count: wait.minutes })}
      text={t('account.waitText')}
      footer={<Button label={buttonLabel} isDisabled onPress={onBack} />}
    >
      <InfoCard
        icon="clock"
        tone="late"
        title={t('account.waitCard')}
        text={t('account.waitUntil', { time: clock(wait.until) })}
      />
      <BankNotice />
    </AccountPage>
  );
}
