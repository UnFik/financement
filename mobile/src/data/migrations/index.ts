import { firstTables } from './001-first-tables';
import { adjustmentBalances } from './002-adjustment-balances';

export const migrations: readonly string[] = [firstTables, adjustmentBalances];
