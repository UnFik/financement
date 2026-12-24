import {
  addDays,
  daysBetween,
  daysInMonth,
  localDate,
  localDateAt,
  parseLocalDate,
  partsOf,
} from './localDate';

describe('localDate', () => {
  it.each([
    [2024, 29],
    [2026, 28],
    [2100, 28],
    [2000, 29],
  ])('gives February %d %d days', (year, days) => {
    expect(daysInMonth(year, 2)).toBe(days);
  });

  it.each(['2026-02-29', '2026-13-01', '2026-00-10', '2026-04-31', '2026-1-1', '', '2026-12-21x'])(
    'refuses "%s"',
    (text) => {
      expect(() => parseLocalDate(text)).toThrow('date_invalid');
    },
  );

  it('refuses a part that is not an integer', () => {
    expect(() => localDate(2026, 1.5, 1)).toThrow('date_invalid');
    expect(() => addDays('2026-12-21', 0.5)).toThrow('date_invalid');
  });

  it.each([
    ['2026-12-21', 1],
    ['2026-12-24', 4],
    ['2026-12-27', 7],
    ['1970-01-01', 4],
    ['1969-12-28', 7],
    ['0001-01-01', 1],
  ] as const)('gives %s the weekday %d', (date, weekday) => {
    expect(partsOf(date).weekday).toBe(weekday);
  });

  it('adds days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(daysBetween('2026-12-24', '2027-01-23')).toBe(30);
  });

  it('agrees with the calendar of JavaScript for each day of 150 years', () => {
    let date = localDate(1950, 1, 1);
    const start = Date.UTC(1950, 0, 1);
    const wrong: string[] = [];
    for (let day = 0; day < 54_787; day += 1) {
      const expected = new Date(start + day * 86_400_000);
      const weekday = expected.getUTCDay() || 7;
      if (date !== expected.toISOString().slice(0, 10) || partsOf(date).weekday !== weekday) {
        wrong.push(date);
      }
      date = addDays(date, 1);
    }
    expect(wrong).toEqual([]);
    expect(date).toBe('2100-01-01');
  });
});

describe('localDateAt', () => {
  it('TGL-1: gives the date of the phone at 00.30', () => {
    const instant = Date.UTC(2026, 11, 20, 17, 30);
    expect(localDateAt(instant, 'Asia/Jakarta')).toBe('2026-12-21');
    expect(localDateAt(instant, 'Asia/Jayapura')).toBe('2026-12-21');
    expect(localDateAt(instant, 'UTC')).toBe('2026-12-20');
  });

  it('refuses an unknown time zone', () => {
    expect(() => localDateAt(0, 'Asia/Nowhere')).toThrow('time_zone_invalid');
  });
});
