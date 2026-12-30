import { namedId } from '@/data/budgets/ids';
import type { MonthKey } from '@/domain/bills/billValues';

export const dueId = (billId: string, key: MonthKey) => namedId('due', `${billId}\n${key}`, 'v3');

export const paymentId = (recordId: string) => namedId('payment', recordId, 'v3');
