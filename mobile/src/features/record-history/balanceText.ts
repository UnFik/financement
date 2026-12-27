import { formatMoney, negateMoney, type Money } from '@/domain/money';
import { isCreditCard, toShownBalance, type WalletType } from '@/domain/wallets/walletType';
import { t } from '@/i18n';

export function balanceText(type: WalletType, balance: Money): string {
  if (!isCreditCard(type)) return formatMoney(balance);
  const owed = toShownBalance(type, balance);
  return owed.amount < 0
    ? t('recordEntry.walletOverpaid', { amount: formatMoney(negateMoney(owed)) })
    : t('recordEntry.walletOwed', { amount: formatMoney(owed) });
}
