import { categoryNameOf } from '@/data/categories/builtInCategories';
import { changeCategory, listCategories } from '@/data/categories/categoryRepository';
import type { DataContext } from '@/data/context';
import { listFavorites, renameFavorite } from '@/data/favorites/favoriteRepository';
import { readItem } from '@/data/sync/items';
import type { Category, Favorite, Wallet } from '@/data/types';
import {
  changeWallet,
  getWallet,
  listArchivedWallets,
  listWallets,
} from '@/data/wallets/walletRepository';
import { DomainError } from '@/domain/errors';
import { isSameName } from '@/domain/records/names';
import { toShownBalance } from '@/domain/wallets/walletType';
import { builtInCategoryNames } from '@/i18n';
import { nameOfCategory } from './categoryNames';
import { useRead } from './useRead';
import { useWrite } from './useWrite';

type Source =
  | { readonly kind: 'wallet'; readonly wallet: Wallet }
  | { readonly kind: 'category'; readonly category: Category }
  | { readonly kind: 'favorite'; readonly favorite: Favorite };

export type NamedItem = Source & {
  readonly id: string;
  readonly group: string;
  readonly name: string;
  readonly savedName: string;
  readonly isArchived: boolean;
};

async function readSavedName(
  { database }: DataContext,
  type: Source['kind'],
  id: string,
): Promise<string | null> {
  const name = (await readItem(database, { type, id }))?.name;
  return typeof name === 'string' ? name : null;
}

async function readNamedItems(context: DataContext): Promise<NamedItem[]> {
  const wallets = [...(await listWallets(context)), ...(await listArchivedWallets(context))];
  const { expense, income, archived } = await listCategories(context);
  const favorites = Object.values(await listFavorites(context)).flat();
  return Promise.all([
    ...wallets.map(async (wallet): Promise<NamedItem> => {
      const { id, name, isArchived } = wallet;
      const savedName = (await readSavedName(context, 'wallet', id)) ?? name;
      return { kind: 'wallet', group: 'wallet', wallet, id, name, savedName, isArchived };
    }),
    ...[...expense, ...income, ...archived].map(async (category): Promise<NamedItem> => {
      const { id, type, builtInKey, isArchived } = category;
      const name = nameOfCategory(category);
      const saved = await readSavedName(context, 'category', id);
      const savedName =
        builtInKey === null
          ? (saved ?? name)
          : categoryNameOf({ builtInKey, name: saved }, builtInCategoryNames);
      const group = `category ${type}`;
      return { kind: 'category', group, category, id, name, savedName, isArchived };
    }),
    ...favorites.map(async (favorite): Promise<NamedItem> => {
      const { id, type, name } = favorite;
      const savedName = (await readSavedName(context, 'favorite', id)) ?? name;
      const group = `favorite ${type}`;
      return { kind: 'favorite', group, favorite, id, name, savedName, isArchived: false };
    }),
  ]);
}

export const numberedOf = (items: readonly NamedItem[]) =>
  items.filter(({ name, savedName, isArchived }) => !isArchived && name !== savedName);

export const countSameName = (items: readonly NamedItem[], { group, savedName }: NamedItem) =>
  items.filter((other) => other.group === group && isSameName(other.savedName, savedName)).length;

interface NewName {
  readonly item: NamedItem;
  readonly name: string;
}

async function changeName(context: DataContext, { item, name }: NewName): Promise<void> {
  const { id } = item;
  if (item.kind === 'favorite') return renameFavorite(context, { id, name });
  if (item.kind === 'category') {
    const { expense, income, archived } = await listCategories(context);
    const category = [...expense, ...income, ...archived].find((other) => other.id === id);
    if (!category) throw new DomainError('category_not_found');
    return changeCategory(context, { id, name, icon: category.icon }, builtInCategoryNames);
  }
  const wallet = await getWallet(context, id);
  if (!wallet) throw new DomainError('wallet_not_found');
  const { type, openingBalance, openingDate } = wallet;
  const shownOpeningBalance = toShownBalance(type, openingBalance);
  return changeWallet(context, { id, name, type, shownOpeningBalance, openingDate });
}

export const useNamedItems = () => useRead(['namedItems'], readNamedItems);

export const useChangeName = () => useWrite(changeName);
