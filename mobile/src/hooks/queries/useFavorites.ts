import {
  addFavorite,
  deleteFavorite,
  listFavorites,
  renameFavorite,
  selectFavorite,
} from '@/data/favorites/favoriteRepository';
import { useRead } from './useRead';
import { useWrite } from './useWrite';

export const useFavorites = () => useRead(['favorites'], listFavorites);

export const useAddFavorite = () => useWrite(addFavorite);

export const useRenameFavorite = () => useWrite(renameFavorite);

export const useSelectFavorite = () => useWrite(selectFavorite);

export const useDeleteFavorite = () => useWrite(deleteFavorite);
