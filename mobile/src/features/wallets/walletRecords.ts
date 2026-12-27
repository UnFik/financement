import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { FixedNames } from '@/data/records/recordList';
import type { CategoryLabel, MoneyRecord } from '@/data/types';
import { builtInCategoryNames, t } from '@/i18n';

export const fixedNames = (): FixedNames => ({
  fee: t('recordEntry.feeTitle'),
  adjustment: t('recordHistory.adjustment'),
});

const nameOf = (category: CategoryLabel) => categoryNameOf(category, builtInCategoryNames);

export function categoryDetail(record: MoneyRecord): string {
  switch (record.kind) {
    case 'split':
      return t('categories.count', { count: record.parts.length });
    case 'transfer':
      return t('recordHistory.transferDetail', {
        source: record.wallet.name,
        destination: record.destinationWallet.name,
      });
    case 'adjustment':
      return record.wallet.name;
    default:
      return nameOf(record.category);
  }
}
