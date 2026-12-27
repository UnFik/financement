import type { WalletType } from '@/domain/wallets/walletType';
import type { ColorName } from '@/theme';

export const walletColors = {
  cash: 'gold',
  bank: 'iris',
  digital: 'mint',
  credit_card: 'rose',
} as const satisfies Record<WalletType, ColorName>;
