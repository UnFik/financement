import { firstTables } from './001-first-tables';
import { adjustmentBalances } from './002-adjustment-balances';
import { fixedCategoryIds } from './003-fixed-category-ids';
import { accountTable } from './004-account';

export const migrations: readonly string[] = [
  firstTables,
  adjustmentBalances,
  fixedCategoryIds,
  accountTable,
];
