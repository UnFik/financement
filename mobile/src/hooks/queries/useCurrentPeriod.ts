import { periodAt } from '@/domain/period';
import type { LocalDate } from '@/domain/localDate';
import { useStartDayHistory } from './useStartDay';

export function useCurrentPeriod(today: LocalDate) {
  const { data: history, error } = useStartDayHistory();
  return { history, period: history && periodAt(today, history), error };
}
