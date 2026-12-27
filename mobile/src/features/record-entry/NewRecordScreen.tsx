import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { Category } from '@/data/types';
import { useCategories } from '@/hooks/queries/useCategories';
import { useDefaultWallets, useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { builtInCategoryNames } from '@/i18n';
import { EntryPage } from './EntryPage';

export function NewRecordScreen() {
  const today = useToday();
  const wallets = useWallets();
  const defaultWallets = useDefaultWallets();
  const categories = useCategories();

  for (const { error } of [wallets, defaultWallets, categories]) {
    if (error) throw error;
  }
  if (!wallets.data || !defaultWallets.data || !categories.data) return null;

  return (
    <EntryPage
      start={{ date: today, ...defaultWallets.data }}
      wallets={wallets.data}
      categories={{
        expense: categories.data.expense.map(optionOf),
        income: categories.data.income.map(optionOf),
      }}
    />
  );
}

const optionOf = (category: Category) => ({
  id: category.id,
  icon: category.icon,
  name: categoryNameOf(category, builtInCategoryNames),
});
