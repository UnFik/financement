import type { FixedNames } from '@/data/records/recordList';
import type { WalletType } from '@/domain/wallets/walletType';
import { t, type TextKey } from '@/i18n';

export const walletTypeNames = {
  cash: 'wallets.typeCash',
  bank: 'wallets.typeBank',
  digital: 'wallets.typeDigital',
  credit_card: 'wallets.typeCreditCard',
} as const satisfies Record<WalletType, TextKey>;

export const fixedNames = (): FixedNames => ({
  fee: t('recordEntry.feeTitle'),
  adjustment: t('recordHistory.adjustment'),
});
