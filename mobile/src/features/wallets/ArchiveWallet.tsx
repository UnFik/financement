import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { SaveFailed } from '@/components/SaveFailed';
import type { Wallet } from '@/data/types';
import { useArchiveWallet } from '@/hooks/queries/useWallets';
import { t } from '@/i18n';
import { WalletNotEmpty } from './WalletNotEmpty';

export function ArchiveWallet({ wallet }: { wallet: Wallet }) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  const { mutate, reset, error, isPending } = useArchiveWallet();
  const isEmpty = wallet.balance.amount === 0;
  const close = () => setIsAsking(false);
  const archive = () =>
    mutate(wallet.id, { onSuccess: () => router.dismissTo('/wallets'), onError: close });

  return (
    <>
      <Button
        label={t('wallets.archive')}
        variant="text"
        onPress={() => {
          reset();
          setIsAsking(true);
        }}
      />
      <ConfirmSheet
        isOpen={isAsking && isEmpty}
        icon="archive"
        question={t('wallets.archiveQuestion', { name: wallet.name })}
        effect={t('wallets.archiveText')}
        confirmLabel={t('wallets.archiveConfirm')}
        cancelLabel={t('common.cancel')}
        isBusy={isPending}
        onConfirm={archive}
        onCancel={close}
      />
      <WalletNotEmpty wallet={wallet} isOpen={isAsking && !isEmpty} onClose={close} />
      <SaveFailed error={error} onRetry={archive} onClose={reset} />
    </>
  );
}
