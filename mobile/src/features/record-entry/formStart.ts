import type { WalletOption } from '@/components/WalletPicker';
import { zeroMoney } from '@/domain/money';
import type { EntryFormStart } from '@/domain/records/entryForm';
import { t } from '@/i18n';

type StartWallet = Pick<WalletOption, 'id' | 'balance'>;

export interface FormStartParams {
  readonly walletId?: string;
  readonly moveBalanceOf?: string;
}

export function formStart(
  start: EntryFormStart,
  wallets: readonly StartWallet[],
  { walletId, moveBalanceOf }: FormStartParams,
): EntryFormStart {
  const wallet = wallets.find(({ id }) => id === (moveBalanceOf ?? walletId));
  if (!wallet) return start;
  const { id, balance } = wallet;
  const others = wallets.filter((other) => other.id !== id);
  const destination = others.find((other) => other.id === start.destinationWalletId) ?? others[0];
  const destinationWalletId = destination?.id ?? null;
  if (moveBalanceOf === undefined) {
    return {
      ...start,
      walletIds: { expense: id, income: id, transfer: id },
      destinationWalletId,
    };
  }
  return {
    ...start,
    type: 'transfer',
    amount: balance.amount > 0 ? balance : zeroMoney,
    name: t('recordEntry.moveBalance'),
    walletIds: { ...start.walletIds, transfer: id },
    destinationWalletId,
  };
}
