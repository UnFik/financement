import { rupiah, sumMoney } from '@/domain/money';
import { daysBetween } from '@/domain/localDate';
import type { MonthKey } from './billValues';
import {
  changeRoutine,
  nextRoutineDate,
  skippedPeriods,
  skipPeriod,
  takePeriodSkipBack,
  waitingPeriods,
  type RoutineData,
  type RoutineTerm,
  type RoutineValues,
} from './routines';

const salary = (from: MonthKey, day: number): RoutineTerm => ({
  from,
  first: from,
  day,
  name: 'Gaji',
  amount: rupiah(5_000_000).amount,
  category_id: 'gaji',
  wallet_id: 'rekening',
  to_wallet_id: null,
});

const values = (rest: Partial<RoutineValues> = {}): RoutineValues => ({
  type: 'income',
  terms: [salary('2026-10', 25)],
  time_zone: 'Asia/Jakarta',
  stopped_on: null,
  created_at: 0,
  updated_at: 0,
  ...rest,
});

const routine = (rest: Partial<RoutineData> = {}): RoutineData => ({
  id: 'gaji',
  values: values(),
  periods: [],
  recordedKeys: [],
  ...rest,
});

const ref = { routine_id: 'gaji', period_key: '2026-10' } as const;
const dates = (data: RoutineData, today: `${number}-${number}-${number}`) =>
  waitingPeriods(data, today).map(({ date }) => date);
const waitingSum = (data: RoutineData) =>
  sumMoney(waitingPeriods(data, '2026-12-21').map(({ amount }) => amount));

describe('waiting periods of a regular record', () => {
  it('R-1.2: two periods wait, the oldest first', () => {
    expect(dates(routine(), '2026-12-21')).toEqual(['2026-10-25', '2026-11-25']);
    expect(waitingSum(routine())).toEqual(rupiah(10_000_000));
    expect(nextRoutineDate(values(), '2026-12-21')).toBe('2026-12-25');
    expect(daysBetween('2026-12-21', '2026-12-25')).toBe(4);
  });

  it('R-1.1: a confirmed period does not wait, and waits again without its record', () => {
    expect(dates(routine({ recordedKeys: ['2026-10'] }), '2026-12-21')).toEqual(['2026-11-25']);
    expect(dates(routine(), '2026-11-24')).toEqual(['2026-10-25']);
  });

  it('a period waits on its day', () => {
    expect(dates(routine(), '2026-10-24')).toEqual([]);
    expect(dates(routine(), '2026-10-25')).toEqual(['2026-10-25']);
  });

  it('D-12: day 31 waits on the last day of a short month', () => {
    const data = routine({ values: values({ terms: [salary('2027-02', 31)] }) });

    expect(dates(data, '2027-04-01')).toEqual(['2027-02-28', '2027-03-31']);
  });
});

describe('skip of a period', () => {
  const skipped = skipPeriod(undefined, ref, 1);
  const data = routine({ periods: [skipped] });

  it('closes only this period', () => {
    expect(dates(data, '2026-12-21')).toEqual(['2026-11-25']);
    expect(waitingSum(data)).toEqual(rupiah(5_000_000));
    expect(skippedPeriods(data, '2026-12-21').map(({ date }) => date)).toEqual(['2026-10-25']);
  });

  it('the period waits again after the skip is taken back', () => {
    const back = routine({ periods: [takePeriodSkipBack(skipped, 2)] });

    expect(dates(back, '2026-12-21')).toEqual(['2026-10-25', '2026-11-25']);
    expect(waitingSum(back)).toEqual(rupiah(10_000_000));
    expect(skippedPeriods(back, '2026-12-21')).toEqual([]);
  });

  it('two taps make one change', () => {
    const back = takePeriodSkipBack(skipped, 2);

    expect(skipPeriod(skipped, ref, 3)).toBe(skipped);
    expect(takePeriodSkipBack(back, 3)).toBe(back);
  });

  it('a record wins over a skip', () => {
    const both = routine({ periods: [skipped], recordedKeys: ['2026-10'] });

    expect(skippedPeriods(both, '2026-12-21')).toEqual([]);
  });

  it('keeps the skipped period of a time before the stop', () => {
    const stopped = { ...data, values: values({ stopped_on: '2026-12-21' }) };

    expect(skippedPeriods(stopped, '2027-02-01')).toHaveLength(1);
  });
});

describe('stop and change of a schedule', () => {
  it('keeps the waiting periods and has no new period after the stop', () => {
    const stopped = values({ stopped_on: '2026-12-21' });
    const data = routine({ values: stopped, recordedKeys: ['2026-10'] });

    expect(dates(data, '2027-02-01')).toEqual(['2026-11-25']);
    expect(nextRoutineDate(stopped, '2026-12-21')).toBeNull();
  });

  it('R-1: a higher salary starts with the period that did not come', () => {
    const { from, first, ...higher } = salary('2026-10', 25);
    const changed = changeRoutine(
      values(),
      { ...higher, amount: rupiah(5_500_000).amount },
      '2026-12-21',
      7,
    );
    const data = routine({ values: changed, recordedKeys: ['2026-10'] });

    expect([from, first]).toEqual(['2026-10', '2026-10']);
    expect(changed.updated_at).toBe(7);
    expect(waitingPeriods(data, '2026-12-25').map(({ date, amount }) => [date, amount])).toEqual([
      ['2026-11-25', rupiah(5_000_000)],
      ['2026-12-25', rupiah(5_500_000)],
    ]);
  });

  it('a change on the day of a period starts with the next period', () => {
    const changed = changeRoutine(values(), salary('2026-10', 28), '2026-12-25', 1);

    expect(changed.terms.at(-1)).toMatchObject({ from: '2027-01', first: '2027-01', day: 28 });
  });

  it('R-1: a period that moves to a passed day of this month waits at once', () => {
    const recordedKeys = ['2026-10', '2026-11'] as const;
    const before = routine({ recordedKeys });
    const moved = changeRoutine(values(), salary('2026-10', 10), '2026-12-21', 1);

    expect(dates(before, '2026-12-21')).toEqual([]);
    expect(dates(routine({ values: moved, recordedKeys }), '2026-12-21')).toEqual(['2026-12-10']);
  });

  it('a second change before the period comes replaces the first', () => {
    const once = changeRoutine(values(), salary('2026-10', 26), '2026-12-21', 1);
    const twice = changeRoutine(once, salary('2026-10', 27), '2026-12-22', 2);

    expect(twice.terms.map(({ from: key, day }) => [key, day])).toEqual([
      ['2026-10', 25],
      ['2026-12', 27],
    ]);
  });
});
