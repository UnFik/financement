import { addDays, daysBetween, type LocalDate } from '@/domain/localDate';
import type { BillKind, BillTerm, BillValues, DueValues, MonthKey } from './billValues';
import { dueOf } from './due';
import { addMonths, dateOfKey, firstSchedule, onceSchedule } from './schedule';

const term = (kind: BillKind, from: MonthKey, day: number, first = from): BillTerm => ({
  from,
  kind,
  first,
  day,
  name: 'Internet',
  is_changing: false,
  amount: 35_000_000,
  category_id: 'internet',
  adds_to_limit: false,
  reminder: 3,
});

const bill = (...terms: BillTerm[]): BillValues => ({
  terms,
  payments: null,
  made_category: true,
  stopped_from: null,
  created_at: 0,
  updated_at: 0,
});

const change = (key: MonthKey, date: LocalDate): DueValues => ({
  bill_id: 'internet',
  due_key: key,
  date,
  is_skipped: false,
  created_at: 0,
  updated_at: 0,
});

const monthlyDates = (from: MonthKey, day: number, count: number) =>
  Array.from({ length: count }, (_, index) =>
    dateOfKey(term('monthly', from, day), addMonths(from, index)),
  );

describe('due dates of a schedule', () => {
  it('TAG-1: day 31 gives the last day of a short month and then day 31 again', () => {
    expect(monthlyDates('2026-12', 31, 6).slice(1)).toEqual([
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
      '2027-05-31',
    ]);
  });

  it.each([29, 30])('TAG-1: day %i gives the last day of February', (day) => {
    const rule = term('monthly', '2026-12', day);
    expect(dateOfKey(rule, '2027-02')).toBe('2027-02-28');
    expect(dateOfKey(rule, '2028-02')).toBe('2028-02-29');
    expect(dateOfKey(rule, '2027-03')).toBe(`2027-03-${day}`);
  });

  it('TAG-19: a yearly bill of 29 February uses 28 February in a normal year', () => {
    const rule = term('yearly', '2027-02', 29);
    expect((['2027-02', '2028-02', '2029-02'] as const).map((key) => dateOfKey(rule, key))).toEqual(
      ['2027-02-28', '2028-02-29', '2029-02-28'],
    );
  });

  it('TAG-19: "Pajak kendaraan" on 15 January starts in 2027 and then comes in 2028', () => {
    const schedule = firstSchedule({ kind: 'yearly', day: 15, month: 1 }, '2026-12-21');
    expect(dateOfKey(schedule, schedule.from)).toBe('2027-01-15');
    expect(dateOfKey(schedule, addMonths(schedule.from, 12))).toBe('2028-01-15');
  });

  it('D-8: a new monthly bill starts on the first date on or after today', () => {
    expect(firstSchedule({ kind: 'monthly', day: 21 }, '2026-12-21').from).toBe('2026-12');
    expect(firstSchedule({ kind: 'monthly', day: 19 }, '2026-12-21').from).toBe('2027-01');
    expect(firstSchedule({ kind: 'monthly', day: 31 }, '2027-02-28').from).toBe('2027-02');
  });

  it('TAG-19: a one-time bill has the typed date', () => {
    const schedule = onceSchedule('2026-12-23');
    expect(dateOfKey(schedule, schedule.from)).toBe('2026-12-23');
  });

  it('TGL-2, TGL-6: a Sunday stays the due date and the days use the local date', () => {
    const date = dateOfKey(term('monthly', '2026-12', 27), '2026-12');
    expect(date).toBe('2026-12-27');
    expect(daysBetween(date, addDays(date, 1))).toBe(1);
  });
});

describe('the name of a due date', () => {
  it('D-7: a different day keeps the key, and the next month keeps day 25', () => {
    const internet = bill(term('monthly', '2026-11', 25));
    const changes = [change('2026-12', '2026-12-28')];
    expect(dueOf(internet, '2026-12', changes)).toMatchObject({
      key: '2026-12',
      date: '2026-12-28',
    });
    expect(dueOf(internet, '2027-01', changes)).toMatchObject({
      key: '2027-01',
      date: '2027-01-25',
    });
  });

  it('D-7: a one-time bill in a different month keeps its key', () => {
    const moved = bill(term('once', '2026-12', 5, '2027-01'));
    expect(dueOf(moved, '2026-12', [])).toMatchObject({ key: '2026-12', date: '2027-01-05' });
  });

  it('D-7: the other values of an own change win, also an empty category and reminder', () => {
    const internet = bill(term('monthly', '2026-11', 25));
    const changes = [
      {
        ...change('2026-12', '2026-12-25'),
        amount: 37_500_000,
        category_id: null,
        reminder: null,
      },
    ];
    expect(dueOf(internet, '2026-12', changes)).toMatchObject({
      ownAmount: 37_500_000,
      categoryId: null,
      reminder: null,
    });
    expect(dueOf(internet, '2027-01', changes)).toMatchObject({
      ownAmount: null,
      categoryId: 'internet',
      reminder: 3,
    });
  });
});
