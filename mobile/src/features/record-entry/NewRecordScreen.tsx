import { useLocalSearchParams } from 'expo-router';
import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { Category } from '@/data/types';
import { useCategories } from '@/hooks/queries/useCategories';
import { useFavorites } from '@/hooks/queries/useFavorites';
import { useDefaultWallets, useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { builtInCategoryNames } from '@/i18n';
import { EntryPage } from './EntryPage';
import { moveBalanceStart } from './moveBalance';

export function NewRecordScreen() {
  const { moveBalanceOf, favoriteId, pick } = useLocalSearchParams<{
    moveBalanceOf?: string;
    favoriteId?: string;
    pick?: string;
  }>();
  const today = useToday();
  const wallets = useWallets();
  const defaultWallets = useDefaultWallets();
  const categories = useCategories();
  const favorites = useFavorites();

  const reads = [wallets, defaultWallets, categories, favorites];
  for (const { error } of reads) {
    if (error) throw error;
  }
  const isCurrent = reads.every(({ isFetchedAfterMount }) => isFetchedAfterMount);
  if (!isCurrent || !wallets.data || !defaultWallets.data || !categories.data || !favorites.data) {
    return null;
  }

  const { expense, income, archived } = categories.data;
  const lists = favorites.data;
  const picked = [...lists.expense, ...lists.income, ...lists.transfer].find(
    ({ id }) => id === favoriteId,
  );
  const feeCategory = [...expense, ...archived].find(({ builtInKey }) => builtInKey === 'fee');
  return (
    <EntryPage
      start={moveBalanceStart({ date: today, ...defaultWallets.data }, wallets.data, moveBalanceOf)}
      wallets={wallets.data}
      categories={{
        expense: expense.map(optionOf),
        income: income.map(optionOf),
      }}
      feeCategory={feeCategory ? optionOf(feeCategory).name : builtInCategoryNames.fee}
      favorites={lists}
      picked={pick && picked ? { pick, name: picked.name } : undefined}
    />
  );
}

const optionOf = (category: Category) => ({
  id: category.id,
  icon: category.icon,
  name: categoryNameOf(category, builtInCategoryNames),
});
