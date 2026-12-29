import { useState } from 'react';
import { Button } from '@/components/Button';
import { SaveFailed } from '@/components/SaveFailed';
import { WalletFields, type WalletValues } from '@/components/WalletFields';
import { zeroMoney } from '@/domain/money';
import { useData } from '@/hooks/DataProvider';
import { useCompleteIntroduction } from '@/hooks/queries/useIntroduction';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { IntroductionStep } from './IntroductionStep';

export function FirstWalletScreen() {
  const { newId } = useData();
  const today = useToday();
  const [id] = useState(() => newId());
  const [values, setValues] = useState<WalletValues>({
    name: '',
    type: 'cash',
    shownOpeningBalance: zeroMoney,
    openingDate: today,
  });
  const complete = useCompleteIntroduction();
  const save = () => complete.mutate({ id, ...values });

  return (
    <>
      <IntroductionStep
        step={3}
        title={t('onboarding.walletTitle')}
        error={complete.error}
        footer={
          <Button label={t('onboarding.finish')} isBusy={complete.isPending} onPress={save} />
        }
      >
        <WalletFields
          values={values}
          today={today}
          error={complete.error}
          typeLook="chips"
          onChange={(next) => {
            complete.reset();
            setValues(next);
          }}
        />
      </IntroductionStep>
      <SaveFailed error={complete.error} onRetry={save} onClose={complete.reset} />
    </>
  );
}
