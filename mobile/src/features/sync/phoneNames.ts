import type { PhoneOnList } from '@/data/sync/phones';
import { t } from '@/i18n';

export interface ShownPhone extends PhoneOnList {
  readonly name: string;
  readonly detail: string;
}

export function shownPhones(phones: readonly PhoneOnList[]): ShownPhone[] {
  const nameOf = ({ name }: PhoneOnList) => name ?? t('sync.otherPhone');
  return phones.map((phone, index) => {
    const name = nameOf(phone);
    const sameBefore = phones.slice(0, index).filter((other) => nameOf(other) === name).length;
    const isNewest = sameBefore > 0 && index === phones.length - 1;
    const order = { number: index + 1 };
    return {
      ...phone,
      name: sameBefore > 0 ? `${name} (${sameBefore + 1})` : name,
      detail: phone.isThisPhone
        ? t('syncPhones.phonesUsed')
        : t(isNewest ? 'syncPhones.phonesNewest' : 'syncPhones.phonesOrder', order),
    };
  });
}
