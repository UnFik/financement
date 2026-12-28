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

export function recordedBalance(type: WalletType, balance: Money) {
  const shown = toShownBalance(type, balance);
  if (!isCreditCard(type)) return { label: t('wallets.adjustRecorded'), value: formatMoney(shown) };
  return shown.amount < 0
    ? { label: t('wallets.adjustRecordedOverpaid'), value: formatMoney(negateMoney(shown)) }
    : { label: t('wallets.adjustRecordedOwed'), value: formatMoney(shown) };
}
