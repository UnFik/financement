import type { BuiltInNames } from '@/data/categories/builtInCategories';
import {
  activateCategory,
  addCategory,
  archiveCategory,
  changeCategory,
  listCategories,
  type CategoryChange,
  type CategoryInput,
} from '@/data/categories/categoryRepository';
import { useRead } from './useRead';
import { useWrite } from './useWrite';

export const useCategories = () => useRead(['categories'], listCategories);

export const useAddCategory = (builtInNames: BuiltInNames) =>
  useWrite((data, input: CategoryInput) => addCategory(data, input, builtInNames));

export const useChangeCategory = (builtInNames: BuiltInNames) =>
  useWrite((data, input: CategoryChange) => changeCategory(data, input, builtInNames));

export const useArchiveCategory = (onArchived?: () => void) =>
  useWrite(archiveCategory, onArchived);

export const useActivateCategory = () => useWrite(activateCategory);
