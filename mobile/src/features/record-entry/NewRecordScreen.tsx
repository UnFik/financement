import { useLocalSearchParams } from 'expo-router';
import { categoryOption, feeCategoryName } from '@/hooks/queries/categoryNames';
import { useCategories } from '@/hooks/queries/useCategories';
import { useFavorites } from '@/hooks/queries/useFavorites';
import { useDefaultWallets, useWallets } from '@/hooks/queries/useWallets';
import { useToday } from '@/hooks/useToday';
import { EntryPage } from './EntryPage';
import { formStart } from './formStart';

export function NewRecordScreen() {
  const { walletId, moveBalanceOf, favoriteId, pick } = useLocalSearchParams<{
    walletId?: string;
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

  const { expense, income } = categories.data;
  const lists = favorites.data;
  const picked = [...lists.expense, ...lists.income, ...lists.transfer].find(
    ({ id }) => id === favoriteId,
  );
  return (
    <EntryPage
      start={formStart({ date: today, ...defaultWallets.data }, wallets.data, {
        walletId,
        moveBalanceOf,
      })}
      wallets={wallets.data}
      categories={{
        expense: expense.map(categoryOption),
        income: income.map(categoryOption),
      }}
      feeCategory={feeCategoryName(categories.data)}
      favorites={lists}
      picked={pick && picked ? { pick, name: picked.name } : undefined}
    />
  );
}
