import type { WalletOption } from '@/components/WalletPicker';
import { zeroMoney } from '@/domain/money';
import type { EntryFormStart } from '@/domain/records/entryForm';
import { t } from '@/i18n';

export function moveBalanceStart(
  start: EntryFormStart,
  wallets: readonly Pick<WalletOption, 'id' | 'balance'>[],
  walletId?: string,
): EntryFormStart {
  const wallet = wallets.find(({ id }) => id === walletId);
  if (!wallet) return start;
  const others = wallets.filter(({ id }) => id !== wallet.id);
  const destination = others.find(({ id }) => id === start.destinationWalletId) ?? others[0];
  return {
    ...start,
    type: 'transfer',
    amount: wallet.balance.amount > 0 ? wallet.balance : zeroMoney,
    name: t('recordEntry.moveBalance'),
    walletIds: { ...start.walletIds, transfer: wallet.id },
    destinationWalletId: destination?.id ?? null,
  };
}
