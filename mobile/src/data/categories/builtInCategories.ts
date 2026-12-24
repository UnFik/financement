import type { BuiltInCategoryKey, CategoryName, CategoryType } from '@/data/types';

interface BuiltInCategory {
  readonly type: CategoryType;
  readonly key: BuiltInCategoryKey;
}

export type BuiltInNames = Readonly<Record<BuiltInCategoryKey, string>>;

export const builtInCategories: readonly BuiltInCategory[] = [
  { type: 'expense', key: 'food' },
  { type: 'expense', key: 'shopping' },
  { type: 'expense', key: 'transport' },
  { type: 'expense', key: 'entertainment' },
  { type: 'expense', key: 'house' },
  { type: 'expense', key: 'health' },
  { type: 'expense', key: 'education' },
  { type: 'expense', key: 'fee' },
  { type: 'expense', key: 'other' },
  { type: 'income', key: 'salary' },
  { type: 'income', key: 'bonus' },
  { type: 'income', key: 'gift' },
  { type: 'income', key: 'other' },
];

export const builtInIcons: Readonly<Record<BuiltInCategoryKey, string>> = {
  food: 'food',
  shopping: 'shopping',
  transport: 'transport',
  entertainment: 'music',
  house: 'house',
  health: 'health',
  education: 'education',
  fee: 'fee',
  salary: 'salary',
  bonus: 'star',
  gift: 'gift',
  other: 'other',
};

export function categoryNameOf(category: CategoryName, builtInNames: BuiltInNames): string {
  return category.builtInKey === null
    ? category.name
    : (category.name ?? builtInNames[category.builtInKey]);
}
