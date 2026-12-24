import { addDays, type LocalDate } from './localDate';
import { nextPeriod, periodOf, previousPeriod } from './period';

describe('periodOf', () => {
  it('uses the calendar month when the start day is 1', () => {
    expect(periodOf('2026-12-24', 1)).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });

  it('R-2.1: puts 24 and 25 December in two periods when the start day is 25', () => {
    expect(periodOf('2026-12-24', 25)).toEqual({ start: '2026-11-25', end: '2026-12-24' });
    expect(periodOf('2026-12-25', 25)).toEqual({ start: '2026-12-25', end: '2027-01-24' });
  });

  it('TGL-5: starts on the last day of a short month', () => {
    expect(periodOf('2027-02-28', 31)).toEqual({ start: '2027-02-28', end: '2027-03-30' });
    expect(periodOf('2027-02-27', 31)).toEqual({ start: '2027-01-31', end: '2027-02-27' });
    expect(periodOf('2028-02-29', 30)).toEqual({ start: '2028-02-29', end: '2028-03-29' });
  });

  it.each([0, 32, 1.5])('refuses the start day %d', (startDay) => {
    expect(() => periodOf('2026-12-24', startDay)).toThrow('start_day_invalid');
  });

  it.each(Array.from({ length: 31 }, (_, index) => index + 1))(
    'TGL-5: has no missing and no double day in ten years for the start day %d',
    (startDay) => {
      let period = periodOf('2024-01-15', startDay);
      const wrong: LocalDate[] = [];
      for (let count = 0; count < 120; count += 1) {
        const next = nextPeriod(period, startDay);
        const isJoined = next.start === addDays(period.end, 1);
        const hasSameEdges =
          periodOf(period.start, startDay).end === period.end &&
          periodOf(period.end, startDay).start === period.start;
        const goesBack = previousPeriod(next, startDay).start === period.start;
        if (!isJoined || !hasSameEdges || !goesBack) wrong.push(period.start);
        period = next;
      }
      expect(wrong).toEqual([]);
      expect(period.start.slice(0, 4)).toMatch(/^203[34]$/);
    },
  );
});
