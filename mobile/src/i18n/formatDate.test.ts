import { formatDate, formatDateRange, formatDay, type DateFormat } from './formatDate';

const monday = { year: 2026, month: 12, day: 21, weekday: 1 };
const saturday = { year: 2026, month: 12, day: 19, weekday: 6 };

describe('formatDate', () => {
  it.each<[DateFormat, string]>([
    ['dayMonth', '21 Des'],
    ['dayMonthYear', '21 Des 2026'],
    ['dayLongMonth', '21 Desember'],
    ['dayLongMonthYear', '21 Desember 2026'],
    ['shortWeekday', 'Sen, 21 Des'],
    ['shortWeekdayYear', 'Sen, 21 Des 2026'],
    ['weekday', 'Senin, 21 Desember'],
    ['weekdayYear', 'Senin, 21 Des 2026'],
    ['monthYear', 'Desember 2026'],
  ])('UMUM-6: %s has the form %s', (format, text) => {
    expect(formatDate(monday, format)).toBe(text);
  });

  it('uses the short name of the day as in the design', () => {
    expect(formatDate(saturday, 'shortWeekday')).toBe('Sab, 19 Des');
  });

  it('has a different name for each month and each day of the week', () => {
    const months = Array.from({ length: 12 }, (_, index) => ({ ...monday, month: index + 1 }));
    const weekdays = Array.from({ length: 7 }, (_, index) => ({ ...monday, weekday: index + 1 }));
    expect(new Set(months.map((date) => formatDate(date, 'dayMonth'))).size).toBe(12);
    expect(new Set(months.map((date) => formatDate(date, 'dayLongMonth'))).size).toBe(12);
    expect(new Set(weekdays.map((date) => formatDate(date, 'shortWeekday'))).size).toBe(7);
    expect(new Set(weekdays.map((date) => formatDate(date, 'weekday'))).size).toBe(7);
  });

  it('gives an error for a month that does not exist', () => {
    expect(() => formatDate({ ...monday, month: 13 }, 'dayMonth')).toThrow(RangeError);
  });
});

describe('formatDay', () => {
  it.each([
    ['dayMonth', '21 Des', '21 Des 2026'],
    ['dayLongMonth', '21 Desember', '21 Desember 2026'],
    ['shortWeekday', 'Sen, 21 Des', 'Sen, 21 Des 2026'],
  ] as const)('decision 97: %s has a year only in a different year', (format, near, far) => {
    expect(formatDay(monday, saturday, format)).toBe(near);
    expect(formatDay(monday, { ...saturday, year: 2027 }, format)).toBe(far);
  });
});

describe('formatDateRange', () => {
  const november = { year: 2026, month: 11, day: 25, weekday: 3 };
  const december = { year: 2026, month: 12, day: 24, weekday: 4 };
  const january = { year: 2027, month: 1, day: 24, weekday: 7 };
  const firstOfDecember = { year: 2026, month: 12, day: 1, weekday: 2 };

  it('shows two months', () => {
    expect(formatDateRange(november, december)).toBe('25 Nov – 24 Des');
    expect(formatDateRange(november, december, 'dayMonthYear')).toBe('25 Nov – 24 Des 2026');
  });

  it('shows two years', () => {
    expect(formatDateRange(december, january)).toBe('24 Des – 24 Jan');
    expect(formatDateRange(december, january, 'dayMonthYear')).toBe('24 Des 2026 – 24 Jan 2027');
  });

  it('shows the month one time in the same month', () => {
    expect(formatDateRange(firstOfDecember, december)).toBe('1–24 Des');
    expect(formatDateRange(firstOfDecember, december, 'dayMonthYear')).toBe('1–24 Des 2026');
  });

  it('shows one day as one date', () => {
    expect(formatDateRange(december, december)).toBe('24 Des');
  });
});
