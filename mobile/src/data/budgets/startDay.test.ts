import { saveRecord } from '@/data/records/recordRepository';
import { listHistory } from '@/data/records/history';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  createBudgetFixtures,
  currentStart,
  nextStart,
  pastStart,
  type BudgetFixtures,
} from '@/test/budgetFixtures';
import { createFailingDriver } from '@/test/failingDriver';
import { startDayId } from './ids';
import { getPeriodBudgets } from './periodBudgets';
import { getStartDay, saveStartDay } from './startDay';

const day25 = parseLocalDate('2026-12-25');
const january25 = parseLocalDate('2027-01-25');

describe('start day and limits', () => {
  let budgets: BudgetFixtures;

  const spend = (id: string, whole: number, date: string) =>
    saveRecord(
      budgets.data,
      budgets.expense({ id, amount: rupiah(whole), date: parseLocalDate(date) }),
    );
  const at = (day: string) => budgets.data.setNow(`${day}T09:00:00+07:00`);
  const periodOfNow = async () => (await getPeriodBudgets(budgets.data)).period;

  beforeEach(async () => {
    budgets = await createBudgetFixtures();
    await budgets.addWallet('cash', 20_000_000, { openingDate: parseLocalDate('2026-10-01') });
  });

  it('has the fixed id of the design for the one item', () => {
    expect(startDayId()).toBe('8f8fbdc2-e7d4-8b27-9bd2-af06990f3493');
  });

  it('TGL-5: starts with day 1 and writes nothing for the same day', async () => {
    await saveStartDay(budgets.data, 1);

    expect(await getStartDay(budgets.data)).toBe(1);
    expect(await budgets.rows('SELECT * FROM start_day')).toEqual([]);
  });

  it('R-2.3: keeps the full limit for a shorter period and gives no warning', async () => {
    await budgets.limit('transport', 1_200_000);
    await saveRecord(
      budgets.data,
      budgets.expense({ amount: rupiah(860_000), categoryId: budgets.category('transport') }),
    );

    await saveStartDay(budgets.data, 25);

    expect((await budgets.read()).period).toEqual({ start: '2026-12-01', end: '2026-12-24' });
    expect(await budgets.card('transport')).toMatchObject({
      limit: 1_200_000,
      percentage: 72,
      left: 340_000,
    });
    expect(await budgets.rows('SELECT * FROM budget_warnings')).toEqual([]);
    expect(await listHistory(budgets.data, 'start_day', startDayId())).toHaveLength(1);
  });

  it('Q-2: starts the next period empty and copies the limits of the transition', async () => {
    await budgets.limit('food', 1_000_000);
    await saveStartDay(budgets.data, 25);

    at('2026-12-25');

    expect((await budgets.read(day25)).budgets).toEqual([]);
    await budgets.copy(day25);
    expect(await budgets.card('food', day25)).toMatchObject({ limit: 1_000_000 });
  });

  it('keeps a prepared limit in the period after the current one', async () => {
    await budgets.limit('food', 1_500_000, nextStart);

    await saveStartDay(budgets.data, 25);

    expect(await budgets.card('food', day25)).toMatchObject({ limit: 1_500_000 });
    expect(await budgets.card('food')).toBeNull();
  });

  it('R-2.2: keeps a past period, its limit and its use', async () => {
    at('2026-11-15');
    await budgets.limit('food', 1_000_000, pastStart);
    at('2026-12-21');
    await spend('early', 250_000, '2026-11-10');
    await spend('late', 150_000, '2026-11-26');

    await saveStartDay(budgets.data, 25);

    expect((await budgets.read(pastStart)).period.end).toBe('2026-11-30');
    expect(await budgets.card('food', pastStart)).toMatchObject({ used: 400_000, left: 600_000 });
  });

  it('counts the records of the transition period and of the next one', async () => {
    await budgets.limit('food', 2_500_000);
    await spend('first', 1_000_000, '2026-12-10');
    await saveStartDay(budgets.data, 25);
    at('2026-12-25');
    await spend('second', 200_000, '2026-12-24');
    await spend('third', 100_000, '2026-12-25');
    await budgets.limit('food', 2_500_000, day25);

    expect(await budgets.card('food')).toMatchObject({ used: 1_200_000, percentage: 48 });
    expect(await budgets.card('food', day25)).toMatchObject({ used: 100_000 });
  });

  describe('with a new start day that is past', () => {
    beforeEach(async () => {
      at('2026-12-26');
      await budgets.limit('food', 2_500_000);
      await budgets.limit('entertainment', 1_000_000);
      await spend('before', 2_680_000, '2026-12-20');
      await budgets.move('entertainment', 'food', 180_000);
      await spend('after', 150_000, '2026-12-26');
      await budgets.limit('food', 1_500_000, nextStart);
      await saveStartDay(budgets.data, 25);
    });

    it('gives the two periods the limits from before the move', async () => {
      expect(await periodOfNow()).toEqual({ start: '2026-12-25', end: '2027-01-24' });
      expect(await budgets.card('food')).toMatchObject({ limit: 2_680_000 });
      expect(await budgets.card('entertainment')).toMatchObject({ limit: 820_000 });
      expect(await budgets.card('food', day25)).toMatchObject({
        limit: 2_500_000,
        used: 150_000,
        percentage: 6,
        left: 2_350_000,
      });
      expect(await budgets.card('entertainment', day25)).toMatchObject({ limit: 1_000_000 });
      expect(await budgets.card('food', january25)).toMatchObject({ limit: 1_500_000 });
      expect((await budgets.read(day25)).marks).toEqual([]);
      expect(await budgets.rows('SELECT * FROM limits')).toHaveLength(3);
    });

    it('writes an own limit for the second period when the user changes it', async () => {
      await budgets.limit('food', 2_000_000, day25);
      await budgets.remove('entertainment', day25);

      expect(await budgets.card('food', day25)).toMatchObject({ limit: 2_000_000 });
      expect(await budgets.card('entertainment', day25)).toBeNull();
      expect(await budgets.card('food')).toMatchObject({ limit: 2_680_000 });
      expect(await budgets.card('entertainment')).toMatchObject({ limit: 820_000 });
    });

    it('writes the own limits of the second period before a move there', async () => {
      await spend('large', 2_500_000, '2026-12-26');

      await expect(budgets.move('entertainment', 'food', 150_000)).resolves.toBe(true);

      expect(await budgets.card('food', day25)).toMatchObject({ limit: 2_650_000 });
      expect(await budgets.card('entertainment', day25)).toMatchObject({ limit: 850_000 });
      expect(await budgets.card('entertainment')).toMatchObject({ limit: 820_000 });
      expect((await budgets.read(day25)).marks).toEqual([]);
    });
  });

  it('returns to one period when the user takes the change back', async () => {
    await budgets.limit('food', 1_000_000);
    await budgets.limit('food', 1_500_000, nextStart);
    await saveStartDay(budgets.data, 25);
    at('2026-12-22');

    await saveStartDay(budgets.data, 1);

    expect((await budgets.read()).period).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect((await budgets.read()).next).toEqual({ start: '2027-01-01', end: '2027-01-31' });
    expect(await budgets.card('food', currentStart)).toMatchObject({ limit: 1_000_000 });
    expect(await budgets.card('food', nextStart)).toMatchObject({ limit: 1_500_000 });
    expect(await listHistory(budgets.data, 'start_day', startDayId())).toHaveLength(2);
  });
});

describe('start day with a failed write', () => {
  it('leaves no part', async () => {
    const { driver, failAfter } = createFailingDriver();
    const budgets = await createBudgetFixtures(driver);
    const state = () =>
      Promise.all(
        ['start_day', 'change_log'].map((table) => budgets.rows(`SELECT * FROM ${table}`)),
      );
    const before = await state();
    let failures = 0;

    for (let calls = 0; ; calls += 1) {
      failAfter(calls);
      const isDone = await saveStartDay(budgets.data, 25).then(
        () => true,
        () => false,
      );
      failAfter(Infinity);
      if (isDone) break;
      failures += 1;
      expect(await state()).toEqual(before);
    }

    expect(failures).toBeGreaterThan(3);
  });
});
