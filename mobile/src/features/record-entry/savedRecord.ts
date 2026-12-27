import type { ReceiptValue } from '@/components/Receipt';
import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { MoneyRecord } from '@/data/types';
import { partsOf } from '@/domain/localDate';
import { formatMoney, negateMoney } from '@/domain/money';
import { builtInCategoryNames, formatDate, t } from '@/i18n';

type SavedEntry = Extract<MoneyRecord, { name: string }>;

interface SavedRecordView {
  readonly type: string;
  readonly amount: string;
  readonly values: readonly ReceiptValue[];
}

export function savedRecordView(record: SavedEntry): SavedRecordView {
  const date = {
    label: t('recordEntry.dateTitle'),
    value: formatDate(partsOf(record.date), 'weekdayYear'),
  };
  const wallet = { label: t('recordEntry.wallet'), value: record.wallet.name };
  const categoryValue = (value: string) => ({ label: t('recordEntry.categoryExpense'), value });

  switch (record.kind) {
    case 'expense':
      return {
        type: t('recordEntry.typeExpense'),
        amount: formatMoney(negateMoney(record.amount)),
        values: [
          date,
          wallet,
          categoryValue(categoryNameOf(record.category, builtInCategoryNames)),
        ],
      };
    case 'income':
      return {
        type: t('recordEntry.typeIncome'),
        amount: formatMoney(record.amount, 'always'),
        values: [
          date,
          wallet,
          categoryValue(categoryNameOf(record.category, builtInCategoryNames)),
        ],
      };
    case 'split':
      return {
        type: t('recordEntry.typeExpense'),
        amount: formatMoney(negateMoney(record.amount)),
        values: [
          date,
          wallet,
          categoryValue(t('recordEntry.savedSplit', { count: record.parts.length })),
        ],
      };
    case 'transfer':
      return {
        type: t('recordEntry.typeTransfer'),
        amount: formatMoney(record.amount),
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
