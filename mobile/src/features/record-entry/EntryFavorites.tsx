import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Favorite } from '@/data/types';
import type { EntryType } from '@/domain/records/recordType';
import { useSelectFavorite } from '@/hooks/queries/useFavorites';
import { inset } from '@/theme';
import { FavoriteChips } from './FavoriteChips';
import { keepOrder } from './favoriteOrder';

export type FavoriteLists = Readonly<Record<EntryType, readonly Favorite[]>>;

interface EntryFavoritesProps {
  type: EntryType;
  name: string;
  favorites: FavoriteLists;
  pageWidth: number;
  onSelect: (name: string) => void;
}

const idsOf = (favorites: readonly Favorite[]) => favorites.map(({ id }) => id);

export function EntryFavorites({
  type,
  name,
  favorites,
  pageWidth,
  onSelect,
}: EntryFavoritesProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const [order] = useState(() => ({
    expense: idsOf(favorites.expense),
    income: idsOf(favorites.income),
    transfer: idsOf(favorites.transfer),
  }));
  const { mutate: saveUse } = useSelectFavorite();
  const width = Math.min(windowWidth - insets.left - insets.right, pageWidth) - 2 * inset.row;

  return (
    <FavoriteChips
      key={`${type} ${width} ${fontScale}`}
      favorites={keepOrder(favorites[type], order[type])}
      name={name}
      width={width}
      rows={type === 'transfer' ? 1 : 2}
      onSelect={(favorite) => {
        Keyboard.dismiss();
        onSelect(favorite.name);
        saveUse(favorite.id);
      }}
      onAdd={() => router.navigate({ pathname: '/favorites/[type]', params: { type, add: '1' } })}
    />
  );
}
