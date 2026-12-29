import { isSameName } from '@/domain/records/names';
import type { WalletType } from '@/domain/wallets/walletType';
import { walletTypeText } from './walletTypeText';

interface NamedWallet {
  name: string;
  type: WalletType;
}

export function typeUnlessInName({ name, type }: NamedWallet): string | undefined {
  const typeText = walletTypeText(type);
  return isSameName(name, typeText) ? undefined : typeText;
}
