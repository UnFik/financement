import { readPlan } from '@/data/budgets/rows';
import { saveStartDay } from '@/data/budgets/startDay';
import { useData } from '@/hooks/DataProvider';
import { useRead } from './useRead';
import { useSend } from './useSend';

export const useStartDayHistory = () =>
  useRead(['startDay'], async (data) => (await readPlan(data.database)).changes);

export function useSaveStartDay() {
  const context = useData();
  return useSend((startDay: number) => saveStartDay(context, startDay));
}
