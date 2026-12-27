import type { Wallet } from '@/data/types';
import { formatMoney, negateMoney, type Money } from '@/domain/money';
import { isCreditCard, toShownBalance } from '@/domain/wallets/walletType';
import { t } from '@/i18n';

export function shareText(share: number, balance: Money): string {
  return share === 0 && balance.amount > 0
    ? t('wallets.shareSmall')
    : t('wallets.share', { percent: share });
}

export function balanceTexts({ type, balance }: Pick<Wallet, 'type' | 'balance'>) {
  if (!isCreditCard(type)) {
    return {
      title: t('wallets.balance'),
      current: t('wallets.balanceCurrent'),
      amount: formatMoney(balance),
    };
  }
  const owed = toShownBalance(type, balance);
  return owed.amount < 0
    ? {
        title: t('wallets.overpaid'),
        current: t('wallets.overpaidCurrent'),
        amount: formatMoney(negateMoney(owed)),
      }
    : {
        title: t('wallets.owed'),
        current: t('wallets.owedCurrent'),
        amount: formatMoney(owed),
      };
}
