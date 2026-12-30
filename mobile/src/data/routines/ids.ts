import { namedId } from '@/data/budgets/ids';
import type { MonthKey } from '@/domain/bills/billValues';

export const routinePeriodId = (routineId: string, key: MonthKey) =>
  namedId('routine-period', `${routineId}\n${key}`, 'v3');

export const routineRecordId = (routineId: string, key: MonthKey) =>
  namedId('routine-record', `${routineId}\n${key}`, 'v3');
