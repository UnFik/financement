import type { LocalDate } from '@/domain/localDate';
import { localDateAt } from '@/domain/localDate';
import type { Database } from './database/types';

export interface DataContext {
  readonly database: Database;
  now(): number;
  newId(): string;
  timeZone(): string;
}

export function todayOf(context: Pick<DataContext, 'now' | 'timeZone'>): LocalDate {
  return localDateAt(context.now(), context.timeZone());
}
