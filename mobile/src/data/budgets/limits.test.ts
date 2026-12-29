import { archiveCategory } from '@/data/categories/categoryRepository';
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
import { saveLimit } from './limits';

describe('limits', () => {
  let budgets: BudgetFixtures;

  const spend = (id: string, whole: number, key: Parameters<BudgetFixtures['category']>[0]) =>
    saveRecord(
      budgets.data,
      budgets.expense({ id, amount: rupiah(whole), categoryId: budgets.category(key) }),
    );
  const totalOf = async (start = currentStart) => {
    const { total } = await budgets.read(start);
    return {
      limit: total.limit.amount / 100,
      left: total.left.amount / 100,
      percentage: total.percentage,
    };
  };

  beforeEach(async () => {
    budgets = await createBudgetFixtures();
    await budgets.addWallet('cash', 10_000_000);
  });

  it('ANG-1: adds a limit, counts the old expenses and keeps the balance', async () => {
    await spend('film', 420_000, 'entertainment');

    await budgets.limit('entertainment', 1_000_000);

    expect(await budgets.card('entertainment')).toMatchObject({ percentage: 42, left: 580_000 });
    expect(await budgets.balanceOf('cash')).toEqual(rupiah(9_580_000));
    const [row] = await budgets.rows<{ id: string }>('SELECT id FROM limits');
    expect(await listHistory(budgets.data, 'limit', row!.id)).toHaveLength(1);
  });

  it('refuses a limit without an amount or a category', async () => {
    const input = { periodStart: currentStart, amount: rupiah(0), categoryId: null };

    await expect(saveLimit(budgets.data, input)).rejects.toMatchObject({
      problems: { amount: 'not_positive', category: 'missing' },
    });
    expect(await budgets.rows('SELECT * FROM limits')).toEqual([]);
  });

  it('refuses an income category', async () => {
    await expect(budgets.limit('salary', 100_000)).rejects.toMatchObject({
      code: 'category_not_found',
    });
  });

  it('prepares the next period and keeps the current limit', async () => {
    await budgets.limit('food', 1_000_000);

    await budgets.limit('food', 1_500_000, nextStart);

    expect(await totalOf(nextStart)).toEqual({ limit: 1_500_000, left: 1_500_000, percentage: 0 });
    expect(await budgets.card('food')).toMatchObject({ limit: 1_000_000 });
  });

  it('ANG-9: two fast taps make one limit with one history row', async () => {
    await Promise.all([budgets.limit('food', 100_000), budgets.limit('food', 100_000)]);

    expect(await budgets.rows('SELECT * FROM limits')).toHaveLength(1);
    expect(await budgets.rows("SELECT * FROM change_log WHERE entity = 'limit'")).toHaveLength(1);
  });

  it('ANG-9: a second save for a category changes its one limit', async () => {
    await budgets.limit('food', 2_500_000);
    await budgets.limit('food', 3_000_000);

    expect(await budgets.rows('SELECT * FROM limits')).toHaveLength(1);
    expect(await budgets.card('food')).toMatchObject({ limit: 3_000_000 });
  });

  it('ANG-7: a change does not touch the past period, which stays read only', async () => {
    budgets.data.setNow('2026-11-15T09:00:00+07:00');
    await budgets.limit('food', 2_000_000, pastStart);
    budgets.data.setNow('2026-12-21T09:00:00+07:00');
    await budgets.limit('food', 2_000_000);

    await budgets.limit('food', 2_500_000);

    expect(await budgets.card('food', pastStart)).toMatchObject({ limit: 2_000_000 });
    expect((await budgets.read(pastStart)).canChange).toBe(false);
    await expect(budgets.limit('food', 1, pastStart)).rejects.toMatchObject({
      code: 'period_fixed',
    });
    await expect(budgets.remove('food', pastStart)).rejects.toMatchObject({
      code: 'period_fixed',
    });
    await expect(budgets.limit('food', 1, parseLocalDate('2027-02-01'))).rejects.toMatchObject({
      code: 'period_fixed',
    });
  });

  it('ANG-12: deletes a limit and keeps the records, the balance and the history', async () => {
    await budgets.limit('entertainment', 1_000_000);
    await budgets.limit('house', 500_000);
    await spend('film', 420_000, 'entertainment');
    await spend('lamp', 100_000, 'house');

    await budgets.remove('entertainment');
    await budgets.remove('entertainment');

    expect(await budgets.card('entertainment')).toBeNull();
    expect(await totalOf()).toMatchObject({ limit: 500_000, left: 400_000 });
    expect(await budgets.rows('SELECT * FROM records')).toHaveLength(2);
    expect(await budgets.balanceOf('cash')).toEqual(rupiah(9_480_000));
    const [row] = await budgets.rows<{ id: string }>(
      'SELECT id FROM limits WHERE deleted_at IS NOT NULL',
    );
    const history = await listHistory(budgets.data, 'limit', row!.id);
    expect(history.at(-1)?.valueAfter).toMatchObject({ deleted_at: expect.any(Number) });
  });

  it('ANG-12: the only deleted limit leaves no card, and a new one uses the same item', async () => {
    await budgets.limit('entertainment', 1_000_000);
    await budgets.remove('entertainment');
    expect((await budgets.read()).budgets).toEqual([]);

    await spend('film', 850_000, 'entertainment');
    await budgets.limit('entertainment', 1_000_000);

    expect(await budgets.card('entertainment')).toMatchObject({ percentage: 85 });
    expect(await budgets.rows('SELECT * FROM limits')).toHaveLength(1);
  });

  it('a new period has no limit and a copy does not add the amount that was left', async () => {
    await budgets.limit('entertainment', 1_000_000);
    await spend('film', 420_000, 'entertainment');
    budgets.data.setNow('2027-01-02T09:00:00+07:00');

    expect((await budgets.read(nextStart)).budgets).toEqual([]);
    await budgets.copy(nextStart);

    expect(await budgets.card('entertainment', nextStart)).toMatchObject({ left: 1_000_000 });
  });

  it('copies the four limits of the period before and does not change that period', async () => {
    budgets.data.setNow('2026-11-15T09:00:00+07:00');
    await budgets.limit('food', 2_500_000, pastStart);
    await budgets.limit('shopping', 1_800_000, pastStart);
    await budgets.limit('transport', 1_200_000, pastStart);
    await budgets.limit('entertainment', 1_000_000, pastStart);
    budgets.data.setNow('2026-12-21T09:00:00+07:00');
    const offer = await budgets.offer();

    expect(offer?.from).toEqual({ start: '2026-11-01', end: '2026-11-30' });
    expect(offer?.to).toEqual({ start: '2026-12-01', end: '2026-12-31' });
    expect(offer?.limits).toHaveLength(4);
    expect((await budgets.read()).budgets).toEqual([]);

    await budgets.copy();
    await budgets.copy();

    expect(await totalOf()).toMatchObject({ limit: 6_500_000 });
    expect(await totalOf(pastStart)).toMatchObject({ limit: 6_500_000 });
    expect(await budgets.rows('SELECT * FROM limits')).toHaveLength(8);
  });

  it('copies only the categories without a limit and without the archived ones', async () => {
    await budgets.limit('food', 2_500_000);
    await budgets.limit('transport', 1_200_000);
    await budgets.limit('entertainment', 1_000_000);
    await budgets.limit('food', 3_000_000, nextStart);
    await archiveCategory(budgets.data, budgets.category('entertainment'));

    const offer = await budgets.offer(nextStart);
    await budgets.copy(nextStart);

    expect(offer?.limits.map(({ category }) => category.id)).toEqual([
      budgets.category('transport'),
    ]);
    expect(await budgets.card('food', nextStart)).toMatchObject({ limit: 3_000_000 });
    expect(await budgets.card('entertainment', nextStart)).toBeNull();
  });

  it('offers no copy when the period before has no limit', async () => {
    expect(await budgets.offer()).toBeNull();
  });

  it('CAT-7: keeps the limit of an archived category and refuses a new one', async () => {
    await budgets.limit('entertainment', 1_000_000);
    await spend('film', 420_000, 'entertainment');
    await archiveCategory(budgets.data, budgets.category('entertainment'));
    await archiveCategory(budgets.data, budgets.category('house'));

    expect(await budgets.card('entertainment')).toMatchObject({ percentage: 42 });
    expect((await budgets.read()).budgets[0]?.category.isArchived).toBe(true);
    await budgets.limit('entertainment', 900_000);
    expect(await budgets.card('entertainment')).toMatchObject({ limit: 900_000 });
    await expect(budgets.limit('house', 100_000)).rejects.toMatchObject({
      code: 'category_archived',
    });
  });
});

describe('limits with a failed write', () => {
  const state = (budgets: BudgetFixtures) =>
    Promise.all(
      ['limits', 'change_log', 'sync_outbox'].map((table) =>
        budgets.rows(`SELECT * FROM ${table}`),
      ),
    );

  it.each(['save', 'delete', 'copy'] as const)('%s leaves no part', async (action) => {
    const { driver, failAfter } = createFailingDriver();
    const budgets = await createBudgetFixtures(driver);
    await budgets.limit('food', 100_000);
    await budgets.limit('house', 200_000);
    const run = {
      save: () => budgets.limit('food', 300_000),
      delete: () => budgets.remove('food'),
      copy: () => budgets.copy(nextStart),
    }[action];
    const before = await state(budgets);
    let failures = 0;

    for (let calls = 0; ; calls += 1) {
      failAfter(calls);
      const isDone = await run().then(
        () => true,
        () => false,
      );
      failAfter(Infinity);
      if (isDone) break;
      failures += 1;
      expect(await state(budgets)).toEqual(before);
    }

    expect(failures).toBeGreaterThan(3);
    expect(await state(budgets)).not.toEqual(before);
  });
});
