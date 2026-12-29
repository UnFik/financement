import { getPeriodBudgets, listBudgetRecords } from '@/data/budgets/periodBudgets';
import { archiveCategory } from '@/data/categories/categoryRepository';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { getWalletCalculation } from '@/data/wallets/walletTotals';
import type { BuiltInCategoryKey, PartInput } from '@/data/types';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import {
  createBudgetFixtures,
  nextStart,
  pastStart,
  type BudgetFixtures,
} from '@/test/budgetFixtures';
import { createFailingDriver } from '@/test/failingDriver';
import { saveAdjustment } from './adjustment';
import { listHistory } from './history';
import { listRecords } from './recordList';
import { changeRecord, getRecord, saveRecord } from './recordRepository';
import { getPeriodTotals } from './recordTotals';
import {
  changeRefund,
  deleteRefund,
  getExpenseRefunds,
  listDeletedRefunds,
  restoreRefund,
  saveRefund,
} from './refunds';
import { recountRefunds } from './refundRows';
import { deleteRecord, removeExpiredRecords, restoreRecord } from './trash';

const day = parseLocalDate;
const today = day('2026-12-21');
const december = periodOf(today, 1);
const names = { fee: 'Biaya transfer', adjustment: 'Penyesuaian saldo' };

describe('refunds', () => {
  let budgets: BudgetFixtures;

  const expense = (
    id: string,
    whole: number,
    key: BuiltInCategoryKey,
    values: { walletId?: string; date?: string; name?: string } = {},
  ) =>
    budgets.expense({
      id,
      amount: rupiah(whole),
      categoryId: budgets.category(key),
      name: values.name ?? id,
      walletId: values.walletId ?? 'cash',
      date: day(values.date ?? '2026-12-21'),
    });
  const spend = (...values: Parameters<typeof expense>) =>
    saveRecord(budgets.data, expense(...values));
  const part = (key: BuiltInCategoryKey, whole: number): PartInput => ({
    categoryId: budgets.category(key),
    amount: rupiah(whole),
  });
  const split = (id: string, parts: PartInput[], whole = 100_000) =>
    budgets.expense({ id, amount: rupiah(whole), parts, name: id });
  const refund = (
    id: string,
    expenseId: string,
    whole: number,
    values: { key?: BuiltInCategoryKey; date?: string } = {},
  ) =>
    saveRefund(budgets.data, {
      id,
      expenseId,
      categoryId: values.key ? budgets.category(values.key) : null,
      amount: rupiah(whole),
      date: day(values.date ?? '2026-12-21'),
    });
  const balance = async (id = 'cash') => (await budgets.balanceOf(id))!.amount / 100;
  const totals = async (period = december) => {
    const { moneyIn, moneyOut } = await getPeriodTotals(budgets.data, period);
    return { moneyIn: moneyIn.amount / 100, moneyOut: moneyOut.amount / 100 };
  };
  const list = (filter = {}) => listRecords(budgets.data, filter, names);
  const state = async (expenseId: string) => (await getExpenseRefunds(budgets.data, expenseId))!;
  const counted = async () =>
    (
      await budgets.rows<{ id: string }>('SELECT id FROM refunds WHERE is_counted = 1 ORDER BY id')
    ).map(({ id }) => id);

  beforeEach(async () => {
    budgets = await createBudgetFixtures();
    await budgets.addWallet('cash', 700_000);
    await budgets.addWallet('bank', 10_000_000);
  });

  describe('a refund of an expense', () => {
    it('ANG-8: a full example', async () => {
      await budgets.limit('shopping', 1_800_000);
      await spend('other', 1_248_000, 'shopping', { walletId: 'bank' });
      await spend('shoes', 300_000, 'shopping');
      expect(await balance()).toBe(400_000);
      expect(await budgets.card('shopping')).toMatchObject({ used: 1_548_000 });

      expect(await refund('back', 'shoes', 100_000)).toHaveProperty('activated', []);

      expect(await balance()).toBe(500_000);
      expect(await budgets.card('shopping')).toMatchObject({
        used: 1_448_000,
        percentage: 80,
        left: 352_000,
      });
      expect(await getRecord(budgets.data, 'shoes')).toMatchObject({ amount: rupiah(300_000) });
      expect(await state('shoes')).toMatchObject({
        canRefund: true,
        left: [{ amount: rupiah(200_000) }],
        refunds: [{ id: 'back', amount: rupiah(100_000), date: today, isCounted: true }],
      });
    });

    it('ANG-8: the entrance is only on an expense', async () => {
      await saveRecord(budgets.data, budgets.transfer({ fee: rupiah(2_500) }));
      await saveRecord(budgets.data, budgets.income({ walletId: 'cash' }));
      await saveAdjustment(budgets.data, {
        id: 'adjustment',
        walletId: 'cash',
        shownRealBalance: rupiah(1),
      });
      const fee = (
        await budgets.rows<{ id: string }>('SELECT id FROM records WHERE transfer_id IS NOT NULL')
      )[0]!.id;
      for (const id of ['transfer', fee, 'salary', 'adjustment']) {
        expect(await getExpenseRefunds(budgets.data, id)).toBeNull();
        await expect(refund(`back-${id}`, id, 1_000)).rejects.toMatchObject({
          code: 'refund_not_allowed',
        });
      }
    });

    it('ANG-8: a refund to a credit card makes the owed amount smaller', async () => {
      await budgets.addWallet('card', 300_000, { type: 'credit_card' });
      await budgets.limit('entertainment', 1_000_000);
      await spend('games', 200_000, 'entertainment', { walletId: 'card' });
      expect(await balance('card')).toBe(-500_000);

      await refund('back', 'games', 200_000);

      expect(await balance('card')).toBe(-300_000);
      expect(await budgets.card('entertainment')).toMatchObject({ used: 0 });
    });

    it('ANG-8: an archived wallet or category keeps the refund and the wallet is active', async () => {
      await budgets.addWallet('old', 100_000);
      await spend('lunch', 100_000, 'food', { walletId: 'old' });
      await archiveWallet(budgets.data, 'old');
      await archiveCategory(budgets.data, budgets.category('food'));

      expect(await refund('back', 'lunch', 50_000)).toMatchObject({
        activated: [{ id: 'old', balance: rupiah(50_000) }],
      });

      expect(await budgets.wallet('old')).toMatchObject({ isArchived: false });
      expect(await state('lunch')).toMatchObject({
        refunds: [{ category: { id: budgets.category('food') } }],
      });
    });

    it('saves a refund one time after two fast taps', async () => {
      await spend('shoes', 300_000, 'shopping');
      await Promise.all([refund('back', 'shoes', 100_000), refund('back', 'shoes', 100_000)]);
      expect(await balance()).toBe(500_000);
      expect(await listHistory(budgets.data, 'refund', 'back')).toHaveLength(1);
    });

    it('keeps no part of a failed write', async () => {
      const { driver, failAfter } = createFailingDriver();
      budgets = await createBudgetFixtures(driver);
      await budgets.addWallet('cash', 700_000);
      await spend('shoes', 300_000, 'shopping');
      for (let call = 0; ; call += 1) {
        failAfter(call);
        const saved = await refund('back', 'shoes', 100_000).then(
          () => true,
          () => false,
        );
        failAfter(Infinity);
        if (saved) break;
        expect(await budgets.rows('SELECT * FROM refunds')).toEqual([]);
        expect(await balance()).toBe(400_000);
      }
      expect(await balance()).toBe(500_000);
    });
  });

  describe('a refund is not income', () => {
    it('ANG-8: the totals of the month', async () => {
      await saveRecord(budgets.data, budgets.income({ amount: rupiah(5_000_000) }));
      await spend('shoes', 800_000, 'shopping', { walletId: 'bank' });
      await refund('back', 'shoes', 100_000);
      expect(await totals()).toEqual({ moneyIn: 5_000_000, moneyOut: 700_000 });
      const wallet = await getWalletCalculation(budgets.data, 'bank');
      expect(wallet).toMatchObject({ moneyIn: rupiah(0), moneyOut: rupiah(700_000) });
      expect(wallet.balance).toEqual(rupiah(9_300_000));
    });

    it('ANG-8: the row and the total of the day', async () => {
      await spend('shoes', 200_000, 'shopping', { date: '2026-12-20' });
      await spend('lunch', 50_000, 'food');
      await refund('back', 'shoes', 100_000);

      const [first] = (await list()).days;

      expect(first).toMatchObject({
        date: today,
        total: rupiah(-50_000),
        records: [{ record: { id: 'lunch' } }],
        refunds: [{ id: 'back', name: 'shoes', shownAmount: rupiah(100_000) }],
      });
    });

    it('ANG-8: the total of a filter', async () => {
      await spend('games', 800_000, 'entertainment', { walletId: 'bank' });
      await refund('back', 'games', 100_000);

      const found = await list({ categoryId: budgets.category('entertainment') });

      expect(found).toMatchObject({ count: 2, total: rupiah(-700_000) });
      expect(await totals()).toMatchObject({ moneyOut: 700_000 });
      expect(await list({ walletId: 'bank' })).toMatchObject({ count: 2 });
      expect(await list({ walletId: 'cash' })).toMatchObject({ count: 0, total: null });
      expect(await list({ search: 'gam' })).toMatchObject({ count: 2 });
      expect(await list({ period: periodOf(day('2026-11-05'), 1) })).toMatchObject({ count: 0 });
    });
  });

  describe('the date of a refund', () => {
    beforeEach(async () => {
      budgets.data.setNow('2026-11-25T09:00:00+07:00');
      await budgets.addWallet('early', 5_000_000, { openingDate: pastStart });
    });

    it('ANG-8, LAP-7: a refund in the next month counts in its month', async () => {
      await budgets.limit('shopping', 1_000_000, pastStart);
      await budgets.limit('shopping', 1_000_000);
      await spend('tv', 600_000, 'shopping', { walletId: 'early', date: '2026-11-20' });
      budgets.data.setNow('2026-12-05T09:00:00+07:00');
      await spend('bag', 500_000, 'shopping', { walletId: 'early', date: '2026-12-05' });

      await refund('back', 'tv', 200_000, { date: '2026-12-05' });

      expect(await budgets.card('shopping')).toMatchObject({
        used: 300_000,
        percentage: 30,
        left: 700_000,
      });
      expect(await budgets.card('shopping', pastStart)).toMatchObject({
        used: 600_000,
        percentage: 60,
        left: 400_000,
      });
    });

    it('TGL-1: refuses a date before the expense and after today', async () => {
      await spend('tv', 600_000, 'shopping', { walletId: 'early', date: '2026-11-20' });
      budgets.data.setNow('2026-12-05T09:00:00+07:00');
      for (const [date, problem] of [
        ['2026-11-19', 'before_expense'],
        ['2026-12-06', 'after_today'],
      ]) {
        await expect(refund('back', 'tv', 200_000, { date })).rejects.toMatchObject({
          problems: [{ field: 'date', problem }],
        });
      }
    });

    it('ANG-8: a refund can be more than the use of the period', async () => {
      await spend('tv', 600_000, 'shopping', { walletId: 'early', date: '2026-11-20' });
      budgets.data.setNow('2026-12-05T09:00:00+07:00');
      await budgets.limit('shopping', 500_000);

      await refund('back', 'tv', 200_000, { date: '2026-12-05' });

      expect(await budgets.card('shopping')).toMatchObject({
        used: -200_000,
        percentage: 0,
        left: 700_000,
      });
      const [found] = (await getPeriodBudgets(budgets.data)).budgets;
      expect(found!.use.cameBack).toEqual(rupiah(200_000));

      await spend('bag', 300_000, 'shopping', { walletId: 'early', date: '2026-12-05' });

      expect(await budgets.card('shopping')).toMatchObject({
        used: 100_000,
        percentage: 20,
        left: 400_000,
      });
      const rows = await listBudgetRecords(budgets.data, budgets.category('shopping'));
      expect(rows.records.map(({ shownAmount }) => shownAmount)).toEqual([rupiah(-300_000)]);
      expect(rows.refunds.map(({ shownAmount }) => shownAmount)).toEqual([rupiah(200_000)]);
    });
  });

  describe('the sum of the refunds', () => {
    beforeEach(async () => {
      await spend('shoes', 300_000, 'shopping');
      await refund('first', 'shoes', 100_000);
    });

    it('ANG-8: two refunds are not more than the expense', async () => {
      await expect(refund('second', 'shoes', 200_001)).rejects.toMatchObject({
        problems: [{ field: 'amount', problem: 'more_than_left', maximum: rupiah(200_000) }],
      });
      await refund('second', 'shoes', 200_000);
      expect(await balance()).toBe(700_000);
      expect(await state('shoes')).toMatchObject({
        canRefund: false,
        left: [{ amount: rupiah(0) }],
      });
      await expect(refund('third', 'shoes', 0)).rejects.toMatchObject({
        problems: [{ field: 'amount', problem: 'not_positive' }],
      });
    });

    it('ANG-8: the expense cannot be smaller than its refunds', async () => {
      await expect(
        changeRecord(budgets.data, expense('shoes', 90_000, 'shopping')),
      ).rejects.toMatchObject({
        code: 'refunds_block_change',
        problems: [{ field: 'amount', cameBack: rupiah(100_000) }],
      });
      expect(await balance()).toBe(500_000);
      await changeRecord(budgets.data, expense('shoes', 100_000, 'shopping'));
      expect(await balance()).toBe(700_000);
    });

    it('ANG-6: the refund follows the category and the wallet', async () => {
      await budgets.limit('shopping', 1_000_000);
      await budgets.limit('entertainment', 1_000_000);
      await spend('other', 300_000, 'shopping', { walletId: 'bank' });
      await spend('film', 50_000, 'entertainment', { walletId: 'bank' });
      expect(await budgets.card('shopping')).toMatchObject({ used: 500_000 });

      await changeRecord(
        budgets.data,
        expense('shoes', 300_000, 'entertainment', { walletId: 'bank' }),
      );

      expect(await budgets.card('shopping')).toMatchObject({ used: 300_000 });
      expect(await budgets.card('entertainment')).toMatchObject({ used: 250_000 });
      expect(await balance()).toBe(700_000);
      expect(await balance('bank')).toBe(9_450_000);
    });

    it('ANG-8: the expense cannot get a date after its refund', async () => {
      await expect(
        changeRecord(budgets.data, expense('shoes', 300_000, 'shopping', { date: '2026-12-22' })),
      ).rejects.toMatchObject({ code: 'input_invalid' });
      await changeRecord(
        budgets.data,
        expense('shoes', 300_000, 'shopping', { date: '2026-12-10' }),
      );
      await changeRefund(budgets.data, {
        id: 'first',
        amount: rupiah(100_000),
        date: day('2026-12-12'),
      });
      await expect(
        changeRecord(budgets.data, expense('shoes', 300_000, 'shopping', { date: '2026-12-13' })),
      ).rejects.toMatchObject({ problems: [{ field: 'date', latestDate: '2026-12-12' }] });
    });

    it('CAT-6: a user changes the amount and the date of a refund', async () => {
      await changeRefund(budgets.data, { id: 'first', amount: rupiah(250_000), date: today });
      expect(await balance()).toBe(650_000);
      await expect(
        changeRefund(budgets.data, { id: 'first', amount: rupiah(300_001), date: today }),
      ).rejects.toMatchObject({ problems: [{ maximum: rupiah(300_000) }] });
      expect(await listHistory(budgets.data, 'refund', 'first')).toHaveLength(2);
    });
  });

  describe('the trash', () => {
    beforeEach(async () => {
      await budgets.limit('shopping', 1_800_000);
      await spend('shoes', 300_000, 'shopping');
      await refund('back', 'shoes', 100_000);
    });

    const numbers = async () => ({
      cash: await balance(),
      used: (await budgets.card('shopping'))!.used,
    });

    it('CAT-6: delete and restore a refund', async () => {
      await deleteRefund(budgets.data, 'back');
      expect(await numbers()).toEqual({ cash: 400_000, used: 300_000 });
      expect(await listDeletedRefunds(budgets.data)).toMatchObject([
        { id: 'back', name: 'shoes', amount: rupiah(100_000), daysLeft: 30 },
      ]);
      await restoreRefund(budgets.data, 'back');
      expect(await numbers()).toEqual({ cash: 500_000, used: 200_000 });
      expect(await listDeletedRefunds(budgets.data)).toEqual([]);
    });

    it('Q-3: the refund goes to the trash and back with its expense', async () => {
      await deleteRecord(budgets.data, 'shoes');
      expect(await numbers()).toEqual({ cash: 700_000, used: 0 });
      expect(await counted()).toEqual([]);
      expect(await listDeletedRefunds(budgets.data)).toEqual([]);
      await expect(restoreRefund(budgets.data, 'back')).rejects.toMatchObject({
        code: 'record_not_found',
      });
      await restoreRecord(budgets.data, 'shoes');
      expect(await numbers()).toEqual({ cash: 500_000, used: 200_000 });
      expect((await state('shoes')).refunds).toHaveLength(1);
    });

    it('Q-3: a refund that was deleted before stays in the trash', async () => {
      await deleteRefund(budgets.data, 'back');
      await deleteRecord(budgets.data, 'shoes');
      await restoreRecord(budgets.data, 'shoes');
      expect(await numbers()).toEqual({ cash: 400_000, used: 300_000 });
      expect(await listDeletedRefunds(budgets.data)).toMatchObject([{ id: 'back' }]);
    });

    it('ANG-8: does not restore a refund that is too much now', async () => {
      await changeRefund(budgets.data, { id: 'back', amount: rupiah(200_000), date: today });
      await deleteRefund(budgets.data, 'back');
      await refund('second', 'shoes', 150_000);
      await expect(restoreRefund(budgets.data, 'back')).rejects.toMatchObject({
        problems: [{ field: 'amount', problem: 'more_than_left', maximum: rupiah(150_000) }],
      });
      expect(await balance()).toBe(550_000);
    });

    it('Q-4: removes a deleted expense and its refunds after 30 days', async () => {
      await deleteRecord(budgets.data, 'shoes');
      budgets.data.setNow('2027-01-19T09:00:00+07:00');
      await removeExpiredRecords(budgets.data);
      expect(await budgets.rows('SELECT * FROM refunds')).toHaveLength(1);
      budgets.data.setNow('2027-01-20T09:00:00+07:00');
      await removeExpiredRecords(budgets.data);
      expect(await budgets.rows('SELECT * FROM refunds')).toEqual([]);
      expect(await budgets.rows("SELECT * FROM records WHERE id = 'shoes'")).toEqual([]);
      expect(await listHistory(budgets.data, 'refund', 'back')).toEqual([]);
    });

    it('Q-4: removes a deleted refund after 30 days and keeps its expense', async () => {
      await deleteRefund(budgets.data, 'back');
      budgets.data.setNow('2027-01-20T09:00:00+07:00');
      await expect(restoreRefund(budgets.data, 'back')).rejects.toMatchObject({
        code: 'refund_not_found',
      });
      await removeExpiredRecords(budgets.data);
      expect(await budgets.rows('SELECT * FROM refunds')).toEqual([]);
      expect(await balance()).toBe(400_000);
      expect(await getRecord(budgets.data, 'shoes')).not.toBeNull();
    });

    it('keeps a deleted expense with a kept refund present', async () => {
      await budgets.data.database.run(
        "UPDATE records SET deleted_at = 1, deleted_date = '2026-12-21' WHERE id = 'shoes'",
      );
      expect(await numbers()).toEqual({ cash: 500_000, used: 200_000 });
      expect(await totals()).toMatchObject({ moneyOut: 200_000 });
      expect(await list()).toMatchObject({ count: 2, total: rupiah(-200_000) });
      expect(await getRecord(budgets.data, 'shoes')).not.toBeNull();
      budgets.data.setNow('2027-02-01T09:00:00+07:00');
      await removeExpiredRecords(budgets.data);
      expect(await budgets.rows("SELECT id FROM records WHERE id = 'shoes'")).toHaveLength(1);
    });
  });

  describe('a split expense', () => {
    const meal = () => split('meal', [part('food', 70_000), part('house', 30_000)]);

    beforeEach(async () => {
      await budgets.limit('food', 1_000_000);
      await budgets.limit('house', 1_000_000);
      await saveRecord(budgets.data, meal());
    });

    const used = async (key: BuiltInCategoryKey) => (await budgets.card(key))!.used;
    const changeParts = (parts: PartInput[], whole = 100_000) =>
      changeRecord(budgets.data, split('meal', parts, whole));

    it('R-4.1: a refund for one part', async () => {
      await refund('back', 'meal', 20_000, { key: 'house' });
      expect([await used('house'), await used('food')]).toEqual([10_000, 70_000]);
      expect(await balance()).toBe(620_000);
      expect(await list({ categoryId: budgets.category('house') })).toMatchObject({
        count: 2,
        total: rupiah(-10_000),
      });
    });

    it('R-4.1: refuses more than the part', async () => {
      await expect(refund('back', 'meal', 40_000, { key: 'house' })).rejects.toMatchObject({
        problems: [{ field: 'amount', maximum: rupiah(30_000) }],
      });
      await expect(refund('back', 'meal', 10_000)).rejects.toMatchObject({
        problems: [{ field: 'category', problem: 'missing' }],
      });
    });

    it('R-4.1: keeps the part of a refund', async () => {
      await refund('back', 'meal', 20_000, { key: 'house' });
      const changes = [
        () => changeRecord(budgets.data, expense('meal', 100_000, 'food', { name: 'meal' })),
        () => changeParts([part('food', 90_000), part('house', 10_000)]),
        () => changeParts([part('food', 70_000), part('entertainment', 30_000)]),
      ];
      for (const change of changes) {
        await expect(change()).rejects.toMatchObject({
          problems: [
            { field: 'amount', categoryId: budgets.category('house'), cameBack: rupiah(20_000) },
          ],
        });
      }
      expect([await used('house'), await used('food')]).toEqual([10_000, 70_000]);
    });

    it('R-4.1: split an expense that has a refund, and join its parts again', async () => {
      await spend('bag', 100_000, 'shopping', { name: 'bag' });
      await refund('back', 'bag', 40_000);
      const divide = (first: number) =>
        changeRecord(
          budgets.data,
          split('bag', [part('shopping', first), part('house', 100_000 - first)]),
        );
      await expect(divide(30_000)).rejects.toMatchObject({
        problems: [{ categoryId: budgets.category('shopping'), cameBack: rupiah(40_000) }],
      });
      await divide(40_000);
      expect(await state('bag')).toMatchObject({
        refunds: [{ category: { id: budgets.category('shopping') }, isCounted: true }],
      });
      expect(await budgets.rows('SELECT category_id FROM refunds')).toEqual([
        { category_id: budgets.category('shopping') },
      ]);
      await changeRecord(budgets.data, expense('bag', 100_000, 'shopping', { name: 'bag' }));
      expect(await budgets.rows('SELECT category_id FROM refunds')).toEqual([
        { category_id: null },
      ]);
    });
  });

  describe('the refunds that count', () => {
    const receive = (id: string, place: number) =>
      budgets.data.database.run(
        `INSERT INTO sync_versions
           (change_id, type, item_id, phone_id, number, place, parents, kind, content)
         VALUES (?, 'refund', ?, 'other', 1, ?, '[]', 'kept', '{"values":{}}')`,
        [`change-${id}`, id, place],
      );
    const recount = () => budgets.data.database.write((sql) => recountRefunds(sql));

    it('ANG-8: the order of the server decides, also when only a place changes', async () => {
      await spend('shoes', 100_000, 'shopping');
      await refund('first', 'shoes', 70_000);
      await budgets.data.database.run(
        `INSERT INTO refunds SELECT 'second', expense_id, category_id, 6000000, local_date,
           time_zone, 0, created_at + 1, updated_at, deleted_at, deleted_date FROM refunds`,
      );
      await recount();
      expect(await counted()).toEqual(['first']);
      expect(await balance()).toBe(670_000);

      await receive('second', 1);
      await receive('first', 2);
      await recount();

      expect(await counted()).toEqual(['second']);
      expect(await balance()).toBe(660_000);
      expect((await state('shoes')).refunds).toMatchObject([
        { id: 'first', isCounted: false },
        { id: 'second', isCounted: true },
      ]);

      await budgets.data.database.run(
        "UPDATE sync_versions SET place = 3 WHERE item_id = 'second'",
      );
      await recount();
      expect(await counted()).toEqual(['first']);
    });
  });

  it('counts a refund of the next period in that period', async () => {
    await spend('shoes', 300_000, 'shopping');
    await refund('back', 'shoes', 100_000);
    expect(await totals(periodOf(nextStart, 1))).toEqual({ moneyIn: 0, moneyOut: 0 });
  });
});
