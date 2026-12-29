import { localDateAt } from '@/domain/localDate';
import { useData } from './DataProvider';
import { useClock } from './useClock';
import { useMoment } from './useMoment';
import { useToday } from './useToday';

export function useChangeTime(): (time: number) => { text: string; isToday: boolean } {
  const { timeZone } = useData();
  const clock = useClock();
  const moment = useMoment();
  const today = useToday();
  return (time) => {
    const isToday = localDateAt(time, timeZone()) === today;
    return { text: isToday ? clock(time) : moment(time), isToday };
  };
}
