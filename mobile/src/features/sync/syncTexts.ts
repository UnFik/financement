import { t } from '@/i18n';

export const changeText = (count: number): string =>
  count > 0 ? t('sync.changeCount', { count }) : t('sync.noChanges');
