import { negateMoney, type Money } from '@/domain/money';

export type WalletType = 'cash' | 'bank' | 'digital' | 'credit_card';

export function isCreditCard(type: WalletType): boolean {
  return type === 'credit_card';
}

export function toShownBalance(type: WalletType, balance: Money): Money {
  return isCreditCard(type) ? negateMoney(balance) : balance;
}

export function fromShownBalance(type: WalletType, amount: Money): Money {
  return toShownBalance(type, amount);
}
