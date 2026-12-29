import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { SaveFailed } from '@/components/SaveFailed';
import { WalletFields, type WalletValues } from '@/components/WalletFields';
import { zeroMoney } from '@/domain/money';
import { useData } from '@/hooks/DataProvider';
import { useArchivedWallets, useCreateWallet, useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { WalletPage } from './WalletPage';

export function NewWalletScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { newId } = useData();
  const today = useToday();
  const active = useWallets();
  const archived = useArchivedWallets();
  const [id] = useState(() => newId());
  const [values, setValues] = useState<WalletValues>({
    name: '',
    type: 'cash',
    shownOpeningBalance: zeroMoney,
    openingDate: today,
  });
  const create = useCreateWallet();
  for (const { error } of [active, archived]) {
    if (error) throw error;
  }
  if (!active.data || !archived.data) return null;
  const finish = () => {
    if (from === 'record') router.back();
    else router.replace({ pathname: '/wallets/[id]/balance', params: { id } });
  };
  const save = () => create.mutate({ id, ...values }, { onSuccess: finish });

  return (
    <WalletPage
      title={t('wallets.add')}
      error={create.error}
      footer={<Button label={t('common.save')} isBusy={create.isPending} onPress={save} />}
    >
      <WalletFields
        values={values}
        today={today}
        otherNames={[...active.data, ...archived.data].map(({ name }) => name)}
        error={create.error}
        typeLook="choices"
        onChange={(next) => {
          create.reset();
          setValues(next);
        }}
      />
      <SaveFailed error={create.error} onRetry={save} onClose={create.reset} />
    </WalletPage>
  );
}
