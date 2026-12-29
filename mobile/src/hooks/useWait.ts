import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useData } from './DataProvider';

const minute = 60_000;

export interface Wait {
  readonly until: number;
  readonly minutes: number;
}

export function useWait() {
  const { now } = useData();
  const [wait, setWait] = useState<Wait | null>(null);
  const until = wait?.until;

  useEffect(() => {
    if (until === undefined) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      const left = until - now();
      setWait(left > 0 ? { until, minutes: Math.ceil(left / minute) } : null);
      if (left > 0) timer = setTimeout(update, left % minute || minute);
    };
    update();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [until, now]);

  const start = (seconds: number) =>
    setWait({ until: now() + seconds * 1000, minutes: Math.ceil(seconds / 60) });
  return { wait, start };
}
