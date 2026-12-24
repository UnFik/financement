import { DomainError } from './errors';

export type LocalDate = `${number}-${number}-${number}`;

export interface LocalDateParts {
  year: number;
  month: number;
  day: number;
  weekday: number;
}

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeapYear ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function localDate(year: number, month: number, day: number): LocalDate {
  const isValid =
    [year, month, day].every(Number.isInteger) &&
    year >= 1 &&
    year <= 9999 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month);
  if (!isValid) throw new DomainError('date_invalid');
  const text = [String(year).padStart(4, '0'), pad(month), pad(day)].join('-');
  return text as LocalDate;
}

export function parseLocalDate(text: string): LocalDate {
  const match = PATTERN.exec(text);
  if (!match) throw new DomainError('date_invalid');
  return localDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

export function partsOf(date: LocalDate): LocalDateParts {
  const [year, month, day] = parseLocalDate(date).split('-').map(Number) as [
    number,
    number,
    number,
  ];
  const remainder = (dayNumber(year, month, day) + 3) % 7;
  return { year, month, day, weekday: ((remainder + 7) % 7) + 1 };
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const { year, month, day } = partsOf(date);
  return fromDayNumber(dayNumber(year, month, day) + days);
}

export function daysBetween(start: LocalDate, end: LocalDate): number {
  const first = partsOf(start);
  const last = partsOf(end);
  return dayNumber(last.year, last.month, last.day) - dayNumber(first.year, first.month, first.day);
}

export function localDateAt(instant: number, timeZone: string): LocalDate {
  const values = new Map(
    dateFormatter(timeZone)
      .formatToParts(instant)
      .map(({ type, value }) => [type, Number(value)]),
  );
  return localDate(values.get('year') ?? 0, values.get('month') ?? 0, values.get('day') ?? 0);
}

function dateFormatter(timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
  } catch {
    throw new DomainError('time_zone_invalid');
  }
}

const pad = (value: number) => String(value).padStart(2, '0');

function dayNumber(year: number, month: number, day: number): number {
  const shiftedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(shiftedYear / 400);
  const yearOfEra = shiftedYear - era * 400;
  const dayOfYear = Math.floor((153 * ((month + 9) % 12) + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146_097 + dayOfEra - 719_468;
}

function fromDayNumber(number: number): LocalDate {
  const shifted = number + 719_468;
  const era = Math.floor(shifted / 146_097);
  const dayOfEra = shifted - era * 146_097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1_460) +
      Math.floor(dayOfEra / 36_524) -
      Math.floor(dayOfEra / 146_096)) /
      365,
  );
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const shiftedMonth = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * shiftedMonth + 2) / 5) + 1;
  const month = shiftedMonth < 10 ? shiftedMonth + 3 : shiftedMonth - 9;
  return localDate(yearOfEra + era * 400 + (month <= 2 ? 1 : 0), month, day);
}
