import { categoryChoice } from '@/components/CategoryPanel';
import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { CategoryLists } from '@/data/categories/categoryRepository';
import type { Category } from '@/data/types';
import { builtInCategoryNames, t } from '@/i18n';

const LIST_NAMES = {
  expense: 'categories.expense',
  income: 'categories.income',
} as const;

export const nameOf = (category: Category) => categoryNameOf(category, builtInCategoryNames);

export const listNameOf = ({ type }: Pick<Category, 'type'>) => t(LIST_NAMES[type]);

const BILL_MARKS = {
  bill: 'categories.fromBill',
  once: 'categories.fromOneTimeBill',
} as const;

export function rowOf(category: Category, otherwise: string) {
  const source = category.madeByBill;
  const detail = source ? t(BILL_MARKS[category.isArchived ? source : 'bill']) : otherwise;
  const { title, icon, tone } = categoryChoice(
    { id: category.id, name: nameOf(category), icon: category.icon },
    detail,
  );
  return { title, detail, icon, tone };
}

export const allOf = ({ expense, income, archived }: CategoryLists) => [
  ...expense,
  ...income,
  ...archived,
];

export const otherNamesOf = (lists: CategoryLists, { id, type }: Pick<Category, 'id' | 'type'>) =>
  allOf(lists)
    .filter((category) => category.type === type && category.id !== id)
    .map(nameOf);
