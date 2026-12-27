import { categoryIconTones, isCategoryIconName } from '@/components/categoryIcons';
import type { IconName } from '@/components/Icon';
import type { IconTone } from '@/components/IconTile';
import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { CategoryLabel, MoneyRecord } from '@/data/types';
import { partsOf } from '@/domain/localDate';
import { formatMoney, negateMoney } from '@/domain/money';
import type { EntryType } from '@/domain/records/recordType';
import { builtInCategoryNames, formatDate, t } from '@/i18n';

export type SavedEntry = Extract<MoneyRecord, { name: string }>;

export interface SavedValue {
  readonly label: string;
  readonly value: string;
}

export interface SavedRecordView {
  readonly type: EntryType;
  readonly amount: string;
  readonly icon: IconName;
  readonly tone: IconTone;
  readonly values: readonly SavedValue[];
}

const pictureOf = ({ icon }: CategoryLabel) => {
  const name = isCategoryIconName(icon) ? icon : 'category';
  return { icon: name, tone: categoryIconTones[name] };
};

export function savedRecordView(record: SavedEntry): SavedRecordView {
  const date = {
    label: t('recordEntry.dateTitle'),
    value: formatDate(partsOf(record.date), 'weekdayYear'),
  };
  const wallet = { label: t('recordEntry.wallet'), value: record.wallet.name };
  const categoryValue = (value: string) => ({ label: t('recordEntry.categoryExpense'), value });

  switch (record.kind) {
    case 'expense':
    case 'income':
      return {
        type: record.kind,
        amount:
          record.kind === 'income'
            ? formatMoney(record.amount, 'always')
            : formatMoney(negateMoney(record.amount)),
        ...pictureOf(record.category),
        values: [
          date,
          wallet,
          categoryValue(categoryNameOf(record.category, builtInCategoryNames)),
        ],
      };
    case 'split':
      return {
        type: 'expense',
        amount: formatMoney(negateMoney(record.amount)),
        icon: 'split',
        tone: 'orange',
        values: [
          date,
          wallet,
          categoryValue(t('recordEntry.savedSplit', { count: record.parts.length })),
        ],
      };
    case 'transfer':
      return {
        type: 'transfer',
        amount: formatMoney(record.amount),
        icon: 'transfer',
        tone: 'lilac',
        values: [
          date,
          { label: t('recordEntry.source'), value: record.wallet.name },
          { label: t('recordEntry.destination'), value: record.destinationWallet.name },
          {
            label: t('recordEntry.feeTitle'),
            value: record.fee ? formatMoney(record.fee) : t('recordEntry.feeNone'),
          },
        ],
      };
  }
}
