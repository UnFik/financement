import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import type { LocalDate } from '@/domain/localDate';
import { useToday } from '@/hooks/useToday';
import { useRead } from './useRead';

export function usePeriodBudgets(periodStart?: LocalDate) {
  const today = useToday();
  return useRead(['budgets', periodStart ?? today], (data) => getPeriodBudgets(data, periodStart));
}
