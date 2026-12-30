import type { RoutineType } from '@/domain/bills/routines';
import { useDefaultWallets, useWallets } from '@/hooks/queries/useWallets';

export function useDefaultWalletId(type: RoutineType): string | null {
  const { data: wallets = [] } = useWallets();
  const { data: defaults } = useDefaultWallets();
  const preferred = defaults?.walletIds[type];
  return (wallets.find(({ id }) => id === preferred) ?? wallets[0])?.id ?? null;
}
