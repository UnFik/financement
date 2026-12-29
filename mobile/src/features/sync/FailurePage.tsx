import { AccountPage } from '@/components/AccountPage';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { t } from '@/i18n';
import { causePicture, causeText, useCause } from './syncErrors';

export interface FailureTexts {
  readonly title: string;
  readonly effect: string;
  readonly info?: string;
}

interface FailurePageProps extends FailureTexts {
  header: string;
  error: Error;
  retryLabel?: string;
  isBusy?: boolean;
  onRetry: () => void;
  onBack: () => void;
}

export function FailurePage({
  header,
  error,
  title,
  effect,
  info,
  retryLabel = t('common.retry'),
  isBusy = false,
  onRetry,
  onBack,
}: FailurePageProps) {
  const cause = useCause()(error);
  return (
    <AccountPage
      header={header}
      onBack={onBack}
      picture={causePicture(cause)}
      title={title}
      text={`${causeText(cause)} ${effect}`}
      footer={
        <>
          <Button label={retryLabel} isBusy={isBusy} onPress={onRetry} />
          <Button label={t('common.back')} variant="text" isDisabled={isBusy} onPress={onBack} />
        </>
      }
    >
      {info && <InfoCard text={info} />}
    </AccountPage>
  );
}
