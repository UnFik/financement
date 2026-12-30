import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { archiveEndedBudgets } from '@/data/bills/archive';
import { addBuiltInCategories } from '@/data/categories/categoryRepository';
import { todayOf, type DataContext } from '@/data/context';
import { removeExpiredRecords } from '@/data/records/trash';
import type { LocalDate } from '@/domain/localDate';
import { useData } from './DataProvider';
import { useWrite } from './queries/useWrite';

const minute = 60_000;

export function useToday(): LocalDate {
  const context = useData();
  const [today, setToday] = useState(() => todayOf(context));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      setToday(todayOf(context));
      timer = setTimeout(update, minute - (context.now() % minute));
    };
    update();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [context]);

  return today;
}

async function startDay(context: DataContext): Promise<void> {
  await addBuiltInCategories(context);
  await removeExpiredRecords(context);
  await archiveEndedBudgets(context);
}

export function useDayStart(): void {
  const today = useToday();
  const { mutate } = useWrite<void, void>(startDay);

  useEffect(() => mutate(), [mutate, today]);
}
