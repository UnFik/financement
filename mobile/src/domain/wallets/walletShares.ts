import type { Money } from '@/domain/money';
import { personalBalance } from './personalBalance';
import { isCreditCard, type WalletType } from './walletType';

interface SharedWallet {
  readonly id: string;
  readonly type: WalletType;
  readonly balance: Money;
}

export function walletShares(wallets: readonly SharedWallet[]): ReadonlyMap<string, number> {
  const ordinary = wallets.filter(({ type }) => !isCreditCard(type));
  const total = BigInt(personalBalance(wallets).amount);
  if (total <= 0n || ordinary.some(({ balance }) => balance.amount < 0)) return new Map();
  const shares = ordinary.map(({ id, balance }) => {
    const hundredfold = BigInt(balance.amount) * 100n;
    return { id, whole: Number(hundredfold / total), rest: hundredfold % total };
  });
  const left = 100 - shares.reduce((sum, { whole }) => sum + whole, 0);
  const rounded = new Set(
    [...shares]
      .sort((a, b) => (a.rest === b.rest ? 0 : a.rest > b.rest ? -1 : 1))
      .slice(0, left)
      .map(({ id }) => id),
  );
  return new Map(shares.map(({ id, whole }) => [id, whole + (rounded.has(id) ? 1 : 0)]));
}
