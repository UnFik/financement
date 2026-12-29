import { parseLocalDate, type LocalDate } from '@/domain/localDate';

export const periodParam = (value: string | undefined): LocalDate | undefined =>
  value ? parseLocalDate(value) : undefined;
