import { localDateAt, partsOf } from '@/domain/localDate';
import { formatDay } from '@/i18n';
import { useData } from './DataProvider';
import { useClock } from './useClock';
import { useToday } from './useToday';

export function useMoment(): (time: number) => string {
  const { timeZone } = useData();
  const clock = useClock();
  const today = partsOf(useToday());
  return (time) => {
    const day = partsOf(localDateAt(time, timeZone()));
    return `${formatDay(day, today, 'dayMonth')}, ${clock(time)}`;
  };
}
