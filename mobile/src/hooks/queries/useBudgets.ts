import {
  copyLimits,
  deleteLimit,
  getCopyOffer,
  saveLimit,
  type LimitInput,
} from '@/data/budgets/limits';
import { saveMove, type MoveInput } from '@/data/budgets/moves';
import { getPeriodBudgets, listBudgetRecords } from '@/data/budgets/periodBudgets';
import { listPeriodMoves } from '@/data/budgets/periodMoves';
import { getThresholdStates } from '@/data/budgets/thresholdStates';
import type { LocalDate } from '@/domain/localDate';
import { useData } from '@/hooks/DataProvider';
import { useToday } from '@/hooks/useToday';
import { useRead } from './useRead';
import { useSend } from './useSend';

export function usePeriodBudgets(periodStart?: LocalDate) {
  const today = useToday();
  return useRead(['budgets', periodStart ?? today], (data) => getPeriodBudgets(data, periodStart));
}

export function useBudgetRecords(categoryId: string | null, periodStart?: LocalDate) {
  const today = useToday();
  return useRead(['budgets', 'records', categoryId, periodStart ?? today], async (data) =>
    categoryId === null ? null : listBudgetRecords(data, categoryId, periodStart),
  );
}

export function usePeriodMoves(periodStart?: LocalDate) {
  const today = useToday();
  return useRead(['budgets', 'moves', periodStart ?? today], (data) =>
    listPeriodMoves(data, periodStart),
  );
}

export function useThresholdStates(categoryId: string, periodStart?: LocalDate) {
  const today = useToday();
  return useRead(['budgets', 'thresholds', categoryId, periodStart ?? today], (data) =>
    getThresholdStates(data, categoryId, periodStart),
  );
}

export const useCopyOffer = (periodStart: LocalDate | null) =>
  useRead(['budgets', 'copy', periodStart], async (data) =>
    periodStart === null ? null : getCopyOffer(data, periodStart),
  );

export function useSaveLimit() {
  const context = useData();
  return useSend((input: LimitInput) => saveLimit(context, input));
}

export function useCopyLimits() {
  const context = useData();
  return useSend((periodStart: LocalDate) => copyLimits(context, periodStart));
}

export function useDeleteLimit() {
  const context = useData();
  return useSend((input: { categoryId: string; periodStart: LocalDate }) =>
    deleteLimit(context, input),
  );
}

export function useSaveMove() {
  const context = useData();
  return useSend((input: MoveInput) => saveMove(context, input));
}
