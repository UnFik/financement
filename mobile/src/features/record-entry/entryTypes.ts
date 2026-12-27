import type { IconName } from '@/components/Icon';
import type { EntryType } from '@/domain/records/recordType';
import type { TextKey } from '@/i18n';
import type { ColorName } from '@/theme';

type EntryTypeName = Capitalize<EntryType>;

interface EntryTypeLook {
  readonly name: Extract<TextKey, `recordEntry.type${EntryTypeName}`>;
  readonly icon: IconName;
  readonly color: ColorName;
}

export const entryTypes = ['expense', 'income', 'transfer'] as const satisfies EntryType[];

export const entryTypeLooks: Readonly<Record<EntryType, EntryTypeLook>> = {
  expense: { name: 'recordEntry.typeExpense', icon: 'expense', color: 'alert' },
  income: { name: 'recordEntry.typeIncome', icon: 'income', color: 'positive' },
  transfer: { name: 'recordEntry.typeTransfer', icon: 'transfer', color: 'focus' },
};
