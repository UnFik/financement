import { addDays, type LocalDate } from './localDate';
import { rupiah, sumMoney } from './money';
import {
  daysIn,
  nextPeriod,
  periodAfter,
  periodAt,
  periodBefore,
  periodOf,
  previewStartDay,
  previousPeriod,
  selectedStartDay,
  type Period,
  type StartDayHistory,
} from './period';

const since = (startDay: number, from: LocalDate): StartDayHistory => [
  { startDay, from, transitionStart: periodOf(addDays(from, -1), 1).start },
];

function change(history: StartDayHistory, startDay: number, today: LocalDate): StartDayHistory {
  return previewStartDay(history, startDay, today)?.history ?? history;
}

function daysFrom(first: LocalDate, last: LocalDate): LocalDate[] {
  const days: LocalDate[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

function periodsFrom(first: LocalDate, last: LocalDate, history: StartDayHistory): Period[] {
  const periods = [periodAt(first, history)];
  for (let next = periods[0]!; next.end < last;) {
    next = periodAfter(next, history);
    periods.push(next);
  }
  return periods;
}

const usedIn = ({ start, end }: Period, expenses: readonly (readonly [LocalDate, number])[]) =>
  sumMoney(
    expenses.filter(([date]) => date >= start && date <= end).map(([, amount]) => rupiah(amount)),
  );

const everyDay = (first: LocalDate, last: LocalDate) =>
  daysFrom(first, last).map((date) => [date, 1_000] as const);

const sumOfAll = (periods: readonly Period[], expenses: ReturnType<typeof everyDay>) =>
  sumMoney(periods.map((period) => usedIn(period, expenses)));

describe('periodAt', () => {
  it('TGL-5: starts on day 1 until the user changes the start day', () => {
    expect(selectedStartDay([])).toBe(1);
    expect(periodAt('2026-12-21', [])).toEqual({ start: '2026-12-01', end: '2026-12-31' });
  });

  it('TGL-5: gives the same periods as before when the start day is 1', () => {
    const different = daysFrom('2024-01-01', '2028-12-31').filter((date) => {
      const old = periodOf(date, 1);
      const period = periodAt(date, []);
      return (
        JSON.stringify([period, periodAfter(period, []), periodBefore(period, [])]) !==
        JSON.stringify([old, nextPeriod(old, 1), previousPeriod(old, 1)])
      );
    });
    expect(different).toEqual([]);
  });

  it('R-2.1: puts 24 and 25 December in two periods', () => {
    const history = since(25, '2026-10-25');
    const expenses = [
      ['2026-12-24', 40_000],
      ['2026-12-25', 60_000],
    ] as const;
    const first = periodAt('2026-12-24', history);
    const second = periodAt('2026-12-25', history);
    expect(first).toEqual({ start: '2026-11-25', end: '2026-12-24' });
    expect(second).toEqual({ start: '2026-12-25', end: '2027-01-24' });
    expect(usedIn(first, expenses)).toEqual(rupiah(40_000));
    expect(usedIn(second, expenses)).toEqual(rupiah(60_000));
  });

  it('TGL-5: starts a short month on its last day with the start day 31', () => {
    const history = since(31, '2026-12-31');
    const expenses = [
      ['2027-02-27', 10_000],
      ['2027-02-28', 20_000],
      ['2027-03-31', 30_000],
    ] as const;
    const periods = periodsFrom('2027-01-31', '2027-04-29', history);
    expect(periods).toEqual([
      { start: '2027-01-31', end: '2027-02-27' },
      { start: '2027-02-28', end: '2027-03-30' },
      { start: '2027-03-31', end: '2027-04-29' },
    ]);
    expect(periods.map((period) => usedIn(period, expenses))).toEqual(
      [10_000, 20_000, 30_000].map(rupiah),
    );
  });

  it('TGL-5: starts a short month on its last day with the start day 30', () => {
    expect(periodsFrom('2027-01-30', '2027-04-29', since(30, '2026-12-30'))).toEqual([
      { start: '2027-01-30', end: '2027-02-27' },
      { start: '2027-02-28', end: '2027-03-29' },
      { start: '2027-03-30', end: '2027-04-29' },
    ]);
  });

  it('TGL-5: uses 28 February in a normal year and 29 February in a leap year', () => {
    const history = since(29, '2026-12-29');
    expect(periodAt('2027-02-28', history)).toEqual({ start: '2027-02-28', end: '2027-03-28' });
    expect(periodAt('2028-02-29', history)).toEqual({ start: '2028-02-29', end: '2028-03-28' });
  });

  it.each(Array.from({ length: 31 }, (_, index) => index + 1))(
    'TGL-5: counts Rp 731.000 of 2027 and 2028 one time with the start day %d',
    (startDay) => {
      const history = change([], startDay, '2026-12-01');
      const periods = periodsFrom('2027-01-01', '2028-12-31', history);
      expect(sumOfAll(periods, everyDay('2027-01-01', '2028-12-31'))).toEqual(rupiah(731_000));
    },
  );
});

describe('previewStartDay', () => {
  it('R-2.3: shows the transition period from day 1 to day 25', () => {
    const preview = previewStartDay([], 25, '2026-12-21')!;
    expect(preview.transition).toEqual({ start: '2026-12-01', end: '2026-12-24' });
    expect(daysIn(preview.transition)).toBe(24);
    expect(preview.next).toEqual({ start: '2026-12-25', end: '2027-01-24' });
    expect(daysIn(preview.next)).toBe(31);
    expect(selectedStartDay(preview.history)).toBe(25);
  });

  it('R-2.3: does not change the history that it gets', () => {
    const history = since(25, '2026-10-25');
    previewStartDay(history, 1, '2026-12-21');
    expect(history).toEqual(since(25, '2026-10-25'));
  });

  it('R-2.3: gives no transition period for the same day', () => {
    expect(previewStartDay(since(25, '2026-10-25'), 25, '2026-12-21')).toBeNull();
    expect(previewStartDay([], 1, '2026-12-21')).toBeNull();
  });

  it.each([0, 32, 1.5])('refuses the start day %d', (startDay) => {
    expect(() => previewStartDay([], startDay, '2026-12-21')).toThrow('start_day_invalid');
  });

  it('R-2.3: divides the records between the transition period and the next one', () => {
    const history = change([], 25, '2026-12-21');
    const expenses = [
      ['2026-12-21', 1_000_000],
      ['2026-12-24', 200_000],
      ['2026-12-25', 100_000],
    ] as const;
    expect(usedIn(periodAt('2026-12-24', history), expenses)).toEqual(rupiah(1_200_000));
    expect(usedIn(periodAt('2026-12-25', history), expenses)).toEqual(rupiah(100_000));
  });

  it('R-2.2: does not change a past period', () => {
    const november = periodAt('2026-11-26', change([], 25, '2026-12-21'));
    const expenses = [
      ['2026-11-10', 250_000],
      ['2026-11-26', 150_000],
    ] as const;
    expect(november).toEqual({ start: '2026-11-01', end: '2026-11-30' });
    expect(usedIn(november, expenses)).toEqual(rupiah(400_000));
  });

  it('R-2.3: makes two periods when the new start day is already past', () => {
    const today = '2026-12-26';
    const history = change([], 25, today);
    const expenses = [
      ['2026-12-24', 2_000_000],
      ['2026-12-25', 100_000],
      ['2026-12-26', 50_000],
    ] as const;
    const current = periodAt(today, history);
    const before = periodBefore(current, history);
    expect(before).toEqual({ start: '2026-12-01', end: '2026-12-24' });
    expect(current).toEqual({ start: '2026-12-25', end: '2027-01-24' });
    expect(usedIn(before, expenses)).toEqual(rupiah(2_000_000));
    expect(usedIn(current, expenses)).toEqual(rupiah(150_000));
  });

  it('R-2.3: goes from day 25 back to day 1', () => {
    const preview = previewStartDay(since(25, '2026-10-25'), 1, '2026-12-21')!;
    expect(preview.transition).toEqual({ start: '2026-11-25', end: '2026-11-30' });
    expect(daysIn(preview.transition)).toBe(6);
    expect(preview.next).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(daysIn(preview.next)).toBe(31);
  });

  it('R-2.3: gives the full month again after a second change before the new day', () => {
    const history = change(change([], 25, '2026-12-21'), 1, '2026-12-22');
    const current = periodAt('2026-12-22', history);
    expect(current).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(periodAfter(current, history)).toEqual({ start: '2027-01-01', end: '2027-01-31' });
  });

  it('R-2.3: replaces a change that did not start with a third day', () => {
    const history = change(change([], 25, '2026-12-21'), 28, '2026-12-22');
    expect(history).toEqual(since(28, '2026-12-28'));
  });

  it('R-2.3: counts Rp 181.000 one time after three changes', () => {
    const first = change([], 25, '2026-12-21');
    const second = change(first, 31, '2027-01-10');
    const history = change(second, 5, '2027-02-15');
    const periods = periodsFrom('2026-11-01', '2027-04-30', history);
    expect(sumOfAll(periods, everyDay('2026-11-01', '2027-04-30'))).toEqual(rupiah(181_000));
    expect(periods).toEqual([
      { start: '2026-11-01', end: '2026-11-30' },
      { start: '2026-12-01', end: '2026-12-24' },
      { start: '2026-12-25', end: '2026-12-30' },
      { start: '2026-12-31', end: '2027-01-30' },
      { start: '2027-01-31', end: '2027-02-04' },
      { start: '2027-02-05', end: '2027-03-04' },
      { start: '2027-03-05', end: '2027-04-04' },
      { start: '2027-04-05', end: '2027-05-04' },
    ]);
  });

  it('R-2.3: ends the current period before the new day when February has no such day', () => {
    const first = change([], 28, '2026-12-01');
    const early = previewStartDay(first, 29, '2027-02-28')!;
    const late = previewStartDay(first, 29, '2027-03-28')!;
    expect(early.transition).toEqual({ start: '2027-02-28', end: '2027-03-28' });
    expect(late.transition).toEqual({ start: '2027-03-28', end: '2027-03-28' });
    expect(early.next).toEqual({ start: '2027-03-29', end: '2027-04-28' });
    expect(late.next).toEqual(early.next);
  });

  it('R-2.3: joins each pair of start days without a missing day or a longer month', () => {
    const wrong: string[] = [];
    const days = Array.from({ length: 31 }, (_, index) => index + 1);
    const dates = ['2027-02-14', '2027-02-28', '2027-03-30', '2028-02-29'] as const;
    for (const old of days) {
      for (const startDay of days.filter((day) => day !== old)) {
        for (const today of dates) {
          const history = change([], old, '2026-06-01');
          const before = periodAt(today, history);
          const { transition, next } = previewStartDay(history, startDay, today)!;
          const isJoined = transition.start === before.start && next.start > transition.end;
          const hasNoGap = addDays(transition.end, 1) === next.start;
          const hasToday = transition.start <= today && today <= next.end;
          if (!isJoined || !hasNoGap || !hasToday || daysIn(transition) > 31) {
            wrong.push(`${old} ${startDay} ${today}`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
