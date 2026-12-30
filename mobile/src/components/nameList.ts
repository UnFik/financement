import { t } from '@/i18n';

export const nameList = (names: readonly string[]) => {
  if (names.length < 2) return names.join('');
  const joint = names.length > 2 ? t('common.andLast') : t('common.and');
  return `${names.slice(0, -1).join(', ')}${joint}${names.at(-1)}`;
};
