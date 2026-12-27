import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { MoneyRecord } from '@/data/types';
import { partsOf } from '@/domain/localDate';
import { formatMoney, negateMoney } from '@/domain/money';
import { builtInCategoryNames, formatDate, t } from '@/i18n';

export interface DetailValue {
  readonly label: string;
  readonly value: string;
}

export interface RecordDetail {
  readonly amount: string;
  readonly type: string;
  readonly values: readonly DetailValue[];
}

export function recordDetail(record: MoneyRecord): RecordDetail | null {
  const date = {
    label: t('recordHistory.date'),
    value: formatDate(partsOf(record.date), 'weekdayYear'),
  };
  const wallet = { label: t('recordHistory.wallet'), value: record.wallet.name };

  switch (record.kind) {
    case 'expense':
    case 'income':
      return {
        amount: formatMoney(
          record.kind === 'income' ? record.amount : negateMoney(record.amount),
          'always',
        ),
        type: t(record.kind === 'income' ? 'recordHistory.income' : 'recordHistory.expense'),
        values: [
          date,
          wallet,
          {
            label: t('recordHistory.category'),
            value: categoryNameOf(record.category, builtInCategoryNames),
          },
        ],
      };
    default:
      return null;
  }
}
