import { formatMoney, negateMoney, type Money } from '@/domain/money';
import { isCreditCard, toShownBalance, type WalletType } from '@/domain/wallets/walletType';
import { t } from '@/i18n';

const TYPE_NAMES = {
  cash: 'recordEntry.walletCash',
  bank: 'recordEntry.walletBank',
  digital: 'recordEntry.walletDigital',
  credit_card: 'recordEntry.walletCreditCard',
} as const satisfies Record<WalletType, string>;

export const typeText = (type: WalletType) => t(TYPE_NAMES[type]);

export function balanceText(type: WalletType, balance: Money): string {
  if (!isCreditCard(type)) return formatMoney(balance);
  const owed = toShownBalance(type, balance);
  return owed.amount < 0
    ? t('recordEntry.walletOverpaid', { amount: formatMoney(negateMoney(owed)) })
    : t('recordEntry.walletOwed', { amount: formatMoney(owed) });
}

export function shareText(share: number, balance: Money): string {
  return share === 0 && balance.amount > 0
    ? t('wallets.shareSmall')
    : t('wallets.share', { percent: share });
}
