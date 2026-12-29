import { parseLocalDate, type LocalDate } from '@/domain/localDate';

export const periodParam = (value: string | undefined): LocalDate | undefined => {
  if (!value) return undefined;
  try {
    return parseLocalDate(value);
  } catch {
    return undefined;
  }
};
