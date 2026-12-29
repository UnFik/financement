import { createDatabase } from '@/data/database/createDatabase';
import { changeRecord, saveRecord } from '@/data/records/recordRepository';
import { deleteRefund, saveRefund } from '@/data/records/refunds';
import { deleteRecord, restoreRecord } from '@/data/records/trash';
import type { BuiltInCategoryKey, EntryInput } from '@/data/types';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  createBudgetFixtures,
  currentStart,
  nextStart,
  pastStart,
  type BudgetFixtures,
} from '@/test/budgetFixtures';
import { createNodeDriver } from '@/test/nodeDriver';
import { saveLimit } from './limits';

const given80 = [80, 'given', null];
const given100 = [100, 'given', null];
const not80 = (reason: string) => [80, 'not_sent', reason];

describe('budget warnings', () => {
  let budgets: BudgetFixtures;
  let database: ReturnType<typeof createNodeDriver>;

  const input = (
    id: string,
    whole: number,
    key: BuiltInCategoryKey = 'entertainment',
    date = '2026-12-21',
  ): EntryInput =>
    budgets.expense({
      id,
      amount: rupiah(whole),
      categoryId: budgets.category(key),
      date: parseLocalDate(date),
      movesOpeningBalance: true,
    });
  const spend = (...values: Parameters<typeof input>) => saveRecord(budgets.data, input(...values));
  const warnings = async (key: BuiltInCategoryKey = 'entertainment', start = currentStart) => {
    const found = (await budgets.read(start)).budgets.find(
      ({ category }) => category.id === budgets.category(key),
    );
    const rows = await budgets.rows<{ threshold: number; status: string; reason: string | null }>(
      `SELECT threshold, status, reason FROM budget_warnings
       WHERE limit_id = '${found?.limitId}' ORDER BY threshold`,
    );
    return rows.map(({ threshold, status, reason }) => [threshold, status, reason]);
  };
  const allRows = () => budgets.rows('SELECT * FROM budget_warnings ORDER BY id');

  beforeEach(async () => {
    database = createNodeDriver();
    budgets = await createBudgetFixtures(database);
    await budgets.addWallet('cash', 10_000_000);
  });

  describe('the new warnings of a write', () => {
    const told = async (write: ReturnType<typeof spend>) =>
      (await write).warnings.map(({ category, threshold, use }) => [
        category.id,
        threshold,
        use.percentage,
      ]);
    const entertainment = () => budgets.category('entertainment');

    beforeEach(() => budgets.limit('entertainment', 1_000_000));

    it('ANG-2: returns the category and the threshold of each new warning one time', async () => {
      expect(await told(spend('first', 800_000))).toEqual([[entertainment(), 80, 80]]);
      expect(await told(spend('second', 10_000))).toEqual([]);
      expect(await told(spend('third', 190_000))).toEqual([[entertainment(), 100, 100]]);
      expect(await told(spend('fourth', 10_000))).toEqual([]);
    });

    it('ANG-2: returns nothing when the app saves the same record again', async () => {
      await spend('first', 800_000);
      expect(await spend('first', 800_000)).toEqual({ activated: [], warnings: [] });
    });

    it('ANG-3: does not return a suppressed warning', async () => {
      expect(await told(spend('first', 1_050_000))).toEqual([[entertainment(), 100, 105]]);
    });

    it('ANG-3: returns the two categories of one split expense', async () => {
      await budgets.limit('food', 100_000);
      const split = budgets.expense({
        id: 'split',
        amount: rupiah(880_000),
        parts: [
          { categoryId: entertainment(), amount: rupiah(800_000) },
          { categoryId: budgets.category('food'), amount: rupiah(80_000) },
        ],
      });
      const found = await told(saveRecord(budgets.data, split));
      expect(found).toHaveLength(2);
      expect(found).toEqual(
        expect.arrayContaining([
          [entertainment(), 80, 80],
          [budgets.category('food'), 80, 80],
        ]),
      );
    });

    it('ANG-2: returns the warning of a change, a restore and a deleted refund', async () => {
      await spend('first', 500_000);
      const changed = changeRecord(budgets.data, input('first', 850_000));
      expect(await told(changed)).toEqual([[entertainment(), 80, 85]]);
      await saveRefund(budgets.data, {
        id: 'back',
        expenseId: 'first',
        categoryId: null,
        amount: rupiah(100_000),
        date: parseLocalDate('2026-12-21'),
      });
      await spend('second', 200_000);
      const removed = deleteRefund(budgets.data, 'back');
      expect(await told(removed)).toEqual([[entertainment(), 100, 105]]);
      expect(await told(deleteRecord(budgets.data, 'second'))).toEqual([]);
      expect(await told(restoreRecord(budgets.data, 'second'))).toEqual([]);
    });

    it('ANG-11: returns the 100% warning of a lower limit, and no 80% warning', async () => {
      await spend('first', 700_000);
      expect(await budgets.limit('entertainment', 800_000)).toEqual([]);
      expect(await budgets.limit('entertainment', 600_000)).toMatchObject([
        { category: { id: entertainment() }, threshold: 100 },
      ]);
    });
  });

  describe('one warning for each threshold', () => {
    beforeEach(() => budgets.limit('entertainment', 1_000_000));

    it('ANG-2: stores one warning at 80% and none for more expenses', async () => {
      await spend('first', 750_000);
      expect(await warnings()).toEqual([]);
      await spend('second', 50_000);
      const stored = await allRows();
      await spend('third', 30_000);
      await spend('fourth', 40_000);
      expect(await warnings()).toEqual([given80]);
      expect(await allRows()).toEqual(stored);
    });

    it('ANG-2: stores one warning when the use reaches 100% later', async () => {
      await spend('first', 870_000);
      await spend('second', 130_000);
      expect(await warnings()).toEqual([given80, given100]);
    });

    it('ANG-2: keeps the warning when the use goes below 80% and reaches it again', async () => {
      await spend('first', 700_000);
      await spend('second', 100_000);
      const stored = await allRows();
      await deleteRecord(budgets.data, 'second');
      await spend('third', 100_000);
      expect(await allRows()).toEqual(stored);
    });

    it('ANG-2: does not warn again after the app closes and opens', async () => {
      await spend('first', 800_000);
      const stored = await allRows();
      const reopened = { ...budgets.data, database: createDatabase(database) };
      await saveRecord(reopened, input('second', 10_000));
      expect(await allRows()).toEqual(stored);
    });

    it('ANG-3: gives only the 100% warning when one record passes the two', async () => {
      await spend('first', 700_000);
      await spend('second', 350_000);
      expect(await warnings()).toEqual([not80('same_record'), given100]);
      const stored = await allRows();
      await deleteRecord(budgets.data, 'second');
      await spend('third', 150_000);
      await spend('fourth', 10_000);
      expect(await allRows()).toEqual(stored);
    });

    it('ANG-6: gives a warning for a changed amount and for a restored record', async () => {
      await spend('first', 700_000);
      await changeRecord(budgets.data, input('first', 850_000));
      expect(await warnings()).toEqual([given80]);
      await spend('second', 200_000);
      await deleteRecord(budgets.data, 'second');
      await restoreRecord(budgets.data, 'second');
      expect(await warnings()).toEqual([given80, given100]);
    });

    it('ANG-6: warns the new category of a moved expense', async () => {
      await budgets.limit('food', 1_000_000);
      await spend('first', 780_000);
      await spend('second', 50_000, 'food');
      await changeRecord(budgets.data, input('second', 50_000));
      expect(await warnings()).toEqual([given80]);
      expect(await warnings('food')).toEqual([]);
    });

    it('ANG-6: gives a warning when the user deletes a refund', async () => {
      await spend('first', 850_000);
      await budgets.data.database.write((sql) => sql.run('DELETE FROM budget_warnings'));
      await saveRefund(budgets.data, {
        id: 'back',
        expenseId: 'first',
        categoryId: null,
        amount: rupiah(100_000),
        date: parseLocalDate('2026-12-21'),
      });
      expect(await allRows()).toEqual([]);
      await deleteRefund(budgets.data, 'back');
      expect(await warnings()).toEqual([given80]);
    });

    it('ANG-2: keeps the warnings when the user deletes and adds the limit again', async () => {
      await spend('first', 850_000);
      const stored = await allRows();
      await budgets.remove('entertainment');
      await budgets.limit('entertainment', 1_000_000);
      expect(await allRows()).toEqual(stored);
    });
  });

  it('ANG-2: gives no warning for a record in a past period', async () => {
    budgets.data.setNow('2026-11-21T09:00:00+07:00');
    await saveLimit(budgets.data, {
      categoryId: budgets.category('entertainment'),
      periodStart: pastStart,
      amount: rupiah(1_000_000),
    });
    await spend('before', 780_000, 'entertainment', '2026-11-20');
    budgets.data.setNow('2026-12-21T09:00:00+07:00');
    await spend('late', 50_000, 'entertainment', '2026-11-20');
    expect((await budgets.card('entertainment', pastStart))?.percentage).toBe(83);
    expect(await allRows()).toEqual([]);
  });

  it('ANG-3: warns the two categories of one split expense', async () => {
    await budgets.limit('food', 1_000_000);
    await budgets.limit('house', 300_000);
    await spend('lunch', 750_000, 'food');
    await spend('soap', 220_000, 'house');
    await saveRecord(
      budgets.data,
      budgets.expense({
        id: 'split',
        amount: rupiah(100_000),
        parts: [
          { categoryId: budgets.category('food'), amount: rupiah(70_000) },
          { categoryId: budgets.category('house'), amount: rupiah(30_000) },
        ],
      }),
    );
    expect(await warnings('food')).toEqual([given80]);
    expect(await warnings('house')).toEqual([given80]);
  });

  describe('a lower limit', () => {
    beforeEach(async () => {
      await budgets.limit('transport', 1_200_000);
      await spend('ride', 860_000, 'transport');
    });

    const change = (whole: number) => budgets.limit('transport', whole);

    it('ANG-11: gives no 80% warning after a move', async () => {
      await budgets.limit('food', 500_000);
      await spend('lunch', 680_000, 'food');
      expect(await budgets.move('transport', 'food', 180_000)).toBe(true);
      expect(await warnings('transport')).toEqual([not80('limit_moved')]);
      await spend('more', 40_000, 'transport');
      expect(await warnings('transport')).toEqual([not80('limit_moved')]);
      await spend('last', 120_000, 'transport');
      expect(await warnings('transport')).toEqual([not80('limit_moved'), given100]);
    });

    it('ANG-11: gives only the 100% warning when the limit goes below the use', async () => {
      await change(800_000);
      expect(await warnings('transport')).toEqual([not80('limit_changed'), given100]);
    });

    it('ANG-11: gives no 80% warning after the user lowers and raises the limit', async () => {
      await change(1_020_000);
      await change(1_200_000);
      await spend('more', 100_000, 'transport');
      expect(await warnings('transport')).toEqual([not80('limit_changed')]);
    });
  });

  it('ANG-11: gives no 80% warning for an added limit', async () => {
    await spend('film', 85_000);
    await budgets.limit('entertainment', 100_000);
    expect(await warnings()).toEqual([not80('limit_added')]);
  });

  it('ANG-11: gives no 80% warning for a copied limit', async () => {
    budgets.data.setNow('2026-11-21T09:00:00+07:00');
    await saveLimit(budgets.data, {
      categoryId: budgets.category('entertainment'),
      periodStart: pastStart,
      amount: rupiah(100_000),
    });
    budgets.data.setNow('2026-12-21T09:00:00+07:00');
    await budgets.remove('entertainment');
    await spend('film', 85_000);
    await budgets.data.database.write((sql) => sql.run('DELETE FROM budget_warnings'));
    await budgets.copy();
    expect(await warnings()).toEqual([not80('limit_copied')]);
  });

  it('ANG-2: gives the warnings again in a new period with an inherited limit', async () => {
    await budgets.limit('entertainment', 1_000_000);
    await spend('first', 1_000_000);
    budgets.data.setNow('2027-01-05T09:00:00+07:00');
    await budgets.limit('entertainment', 1_000_000, nextStart);
    await spend('second', 800_000, 'entertainment', '2027-01-05');
    expect(await warnings('entertainment', nextStart)).toEqual([given80]);
    expect(await allRows()).toHaveLength(3);
  });
});
