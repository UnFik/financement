import { t } from '@/i18n';

export const recordText = (count: number): string =>
  count > 0 ? t('account.recordCount', { count }) : t('account.recordNone');

export const recordTextInside = (count: number): string =>
  count > 0 ? t('account.recordCount', { count }) : t('account.recordNoneInside');
