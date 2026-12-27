import type { Money } from '@/domain/money';
import { t } from '@/i18n';

export function shareText(share: number, balance: Money): string {
  return share === 0 && balance.amount > 0
    ? t('wallets.shareSmall')
    : t('wallets.share', { percent: share });
}
