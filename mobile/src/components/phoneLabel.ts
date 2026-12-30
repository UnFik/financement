import { t } from '@/i18n';

interface PhoneOfChange {
  readonly phoneName: string | null;
  readonly isThisPhone: boolean;
}

export function phoneLabel(phones: readonly PhoneOfChange[], phone: PhoneOfChange): string {
  if (phone.isThisPhone) return t('syncQuestions.thisPhone');
  const isPair = phones.length === 2 && phones.some(({ isThisPhone }) => isThisPhone);
  return (isPair ? null : phone.phoneName) ?? t('sync.otherPhone');
}

export const thisPhoneFirst = <T extends PhoneOfChange>(items: readonly T[]): T[] =>
  [...items].sort((first, second) => Number(second.isThisPhone) - Number(first.isThisPhone));
