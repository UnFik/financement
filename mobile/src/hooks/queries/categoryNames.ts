import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { Category, CategoryLabel } from '@/data/types';
import { builtInCategoryNames } from '@/i18n';

export const nameOfCategory = (category: CategoryLabel) =>
  categoryNameOf(category, builtInCategoryNames);

export const categoryOption = (category: Category) => ({
  id: category.id,
  icon: category.icon,
  name: nameOfCategory(category),
});

export function feeCategoryName(lists: {
  readonly expense: readonly Category[];
  readonly archived: readonly Category[];
}): string {
  const fee = [...lists.expense, ...lists.archived].find(({ builtInKey }) => builtInKey === 'fee');
  return fee ? nameOfCategory(fee) : builtInCategoryNames.fee;
}
