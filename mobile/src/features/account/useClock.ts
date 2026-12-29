import { useData } from '@/hooks/DataProvider';

export function useClock(): (time: number) => string {
  const { timeZone } = useData();
  return (time) => {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timeZone(),
      numberingSystem: 'latn',
      hourCycle: 'h23',
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(time);
    const valueOf = (type: 'hour' | 'minute') => parts.find((part) => part.type === type)?.value;
    return `${valueOf('hour')}.${valueOf('minute')}`;
  };
}
