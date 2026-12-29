import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { SaveFailed } from '@/components/SaveFailed';
import { WalletFields, type WalletValues } from '@/components/WalletFields';
import type { Wallet } from '@/data/types';
import { toShownBalance } from '@/domain/wallets/walletType';
import { useArchivedWallets, useChangeWallet, useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { ArchiveWallet } from './ArchiveWallet';
import { WalletById } from './WalletById';
import { WalletPage } from './WalletPage';

export function ChangeWalletScreen() {
  return (
    <WalletById title={t('wallets.change')}>
      {(wallet) => <ChangeWallet key={wallet.id} wallet={wallet} />}
    </WalletById>
  );
}

function ChangeWallet({ wallet }: { wallet: Wallet }) {
  const router = useRouter();
  const today = useToday();
  const active = useWallets();
  const archived = useArchivedWallets();
  const [values, setValues] = useState<WalletValues>({
    name: wallet.name,
    type: wallet.type,
    shownOpeningBalance: toShownBalance(wallet.type, wallet.openingBalance),
    openingDate: wallet.openingDate,
  });
  const change = useChangeWallet();
  for (const { error } of [active, archived]) {
    if (error) throw error;
  }
  if (!active.data || !archived.data) return null;
  const otherNames = [...active.data, ...archived.data]
    .filter(({ id }) => id !== wallet.id)
    .map(({ name }) => name);
  const save = () =>
    change.mutate({ id: wallet.id, ...values }, { onSuccess: () => router.back() });

  return (
    <WalletPage
      title={t('wallets.change')}
      error={change.error}
      footer={
        !wallet.isArchived && (
          <>
            <Button label={t('common.save')} isBusy={change.isPending} onPress={save} />
            <ArchiveWallet wallet={wallet} />
          </>
        )
      }
    >
      <WalletFields
        values={values}
        today={today}
        otherNames={otherNames}
        error={change.error}
        typeLook="change"
        onChange={(next) => {
          change.reset();
          setValues(next);
        }}
      />
      <SaveFailed error={change.error} onRetry={save} onClose={change.reset} />
    </WalletPage>
  );
}
