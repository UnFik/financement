import type { BudgetRecords } from '@/data/budgets/periodBudgets';
import type { LocalDate } from '@/domain/localDate';
import { sumMoney } from '@/domain/money';

export type BudgetRow =
  | { readonly type: 'record'; readonly value: BudgetRecords['records'][number] }
  | { readonly type: 'refund'; readonly value: BudgetRecords['refunds'][number] };

const facts = (row: BudgetRow) =>
  row.type === 'record' ? row.value.record : { ...row.value, id: row.value.id };

const amountOf = (row: BudgetRow) => row.value.shownAmount;

const isCounted = (row: BudgetRow) => row.type === 'refund' || row.value.isCounted;

export function budgetDays({ records, refunds }: BudgetRecords) {
  const rows: BudgetRow[] = [
    ...records.map((value) => ({ type: 'record', value }) as const),
    ...refunds.map((value) => ({ type: 'refund', value }) as const),
  ].sort((first, second) => {
    const [a, b] = [facts(first), facts(second)];
    return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
  });
  const days = new Map<LocalDate, BudgetRow[]>();
  for (const row of rows) {
    const { date } = facts(row);
    days.set(date, [...(days.get(date) ?? []), row]);
  }
  return [...days].map(([date, data]) => ({
    date,
    total: sumMoney(data.filter(isCounted).map(amountOf)),
    data,
  }));
}
