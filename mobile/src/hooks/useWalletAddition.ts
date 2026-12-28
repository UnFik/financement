import { useRouter } from 'expo-router';
import { useState } from 'react';
import type { WalletSide } from '@/domain/records/entryForm';

interface WalletAddition {
  readonly side: WalletSide;
  readonly knownIds: readonly string[];
}

export function useWalletAddition(
  wallets: readonly { readonly id: string }[],
  onAdded: (side: WalletSide, walletId: string) => void,
) {
  const router = useRouter();
  const [addition, setAddition] = useState<WalletAddition | null>(null);
  const newWallet = addition && wallets.find(({ id }) => !addition.knownIds.includes(id));
  if (newWallet) {
    setAddition(null);
    onAdded(addition.side, newWallet.id);
  }
  return (side: WalletSide) => {
    setAddition({ side, knownIds: wallets.map(({ id }) => id) });
    router.navigate({ pathname: '/wallets/new', params: { from: 'record' } });
  };
}
