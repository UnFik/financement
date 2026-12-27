import type { BuiltInCategoryKey, CategoryName, CategoryType } from '@/data/types';

interface BuiltInCategory {
  readonly id: string;
  readonly type: CategoryType;
  readonly key: BuiltInCategoryKey;
}

export type BuiltInNames = Readonly<Record<BuiltInCategoryKey, string>>;

export const builtInCategories: readonly BuiltInCategory[] = [
  { id: '5c65a6bf-8240-5934-879c-7ddb7f102258', type: 'expense', key: 'food' },
  { id: '20f42631-218e-5360-8cbf-a15ba5b28da9', type: 'expense', key: 'shopping' },
  { id: 'c6fe92c8-1f05-5bb0-837c-3cf0a6eb099a', type: 'expense', key: 'transport' },
  { id: 'f9396c57-eb17-5a51-a0b3-0743fd7d9137', type: 'expense', key: 'entertainment' },
  { id: 'b3f5ec3b-3294-5401-8cec-367e7b4355ee', type: 'expense', key: 'house' },
  { id: '30f847e9-1039-579d-8273-6a032df5d603', type: 'expense', key: 'health' },
  { id: 'ad53c20d-7daf-5841-9f67-7a56328ed791', type: 'expense', key: 'education' },
  { id: '1a2fed0e-d445-53ca-b70c-7a259309e6b9', type: 'expense', key: 'fee' },
  { id: '5d2357f0-fbab-5933-b555-59e2a1b0ac84', type: 'expense', key: 'other' },
  { id: 'cb214a64-12aa-5310-be23-b1b6c88f47d3', type: 'income', key: 'salary' },
  { id: '39223ac5-4210-5737-a610-3bb98d6be6c8', type: 'income', key: 'bonus' },
  { id: '409b668b-3ed9-5d17-974a-84a265c05353', type: 'income', key: 'gift' },
  { id: '3dde7bd6-39c9-5912-9aed-bbdccc9c69b1', type: 'income', key: 'other' },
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
