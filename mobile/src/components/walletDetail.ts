import type { Money } from '@/domain/money';
import { isSameName } from '@/domain/records/names';
import type { WalletType } from '@/domain/wallets/walletType';
import { t } from '@/i18n';
import { balanceText } from './balanceText';
import { walletTypeText } from './walletTypeText';

interface NamedWallet {
  name: string;
  type: WalletType;
}

export function typeUnlessInName({ name, type }: NamedWallet): string | undefined {
  const typeText = walletTypeText(type);
  return isSameName(name, typeText) ? undefined : typeText;
}

export function walletDetail(wallet: NamedWallet & { balance: Money }): string {
  const type = typeUnlessInName(wallet);
  const balance = balanceText(wallet.type, wallet.balance);
  return type ? t('recordEntry.walletDetail', { type, balance }) : balance;
}
