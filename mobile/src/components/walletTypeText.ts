import type { WalletType } from '@/domain/wallets/walletType';
import { t, type TextKey } from '@/i18n';

const TYPE_NAMES = {
  cash: 'wallets.typeCash',
  bank: 'wallets.typeBank',
  digital: 'wallets.typeDigital',
  credit_card: 'wallets.typeCreditCard',
} as const satisfies Record<WalletType, TextKey>;

export const walletTypeText = (type: WalletType) => t(TYPE_NAMES[type]);
