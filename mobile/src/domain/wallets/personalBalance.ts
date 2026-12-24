import { sumMoney, type Money } from '@/domain/money';
import { isCreditCard, type WalletType } from './walletType';

interface WalletBalance {
  readonly type: WalletType;
  readonly balance: Money;
}

export function personalBalance(wallets: readonly WalletBalance[]): Money {
  return sumMoney(wallets.filter(({ type }) => !isCreditCard(type)).map(({ balance }) => balance));
}
