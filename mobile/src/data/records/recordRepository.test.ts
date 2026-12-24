import { addBuiltInCategories, listCategories } from '@/data/categories/categoryRepository';
import type { BuiltInCategoryKey, EntryInput } from '@/data/types';
import { createWallet, getWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { money, rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { listHistory } from './history';
import { getRecord, saveRecord } from './recordRepository';

const today = parseLocalDate('2026-12-21');

describe('recordRepository', () => {
  let data: TestData;
  let categoryIds: Map<string, string>;

  const category = (key: BuiltInCategoryKey, type = 'expense') =>
    categoryIds.get(`${type} ${key}`) ?? '';
  const addWallet = (id: string, name: string, whole: number, values = {}) =>
    createWallet(data, {
      id,
      name,
      type: 'cash',
      shownOpeningBalance: rupiah(whole),
      openingDate: parseLocalDate('2026-12-01'),
      ...values,
    });
  const balanceOf = async (id: string) => (await getWallet(data, id))?.balance;
  const expense = (values: Partial<EntryInput> = {}) =>
    ({
      id: 'coffee',
      type: 'expense',
      amount: rupiah(18_000),
      name: 'Kopi',
      date: today,
      walletId: 'cash',
      categoryId: category('food'),
      ...values,
    }) as EntryInput;
  const income = (values: Partial<EntryInput> = {}) =>
    expense({
      id: 'salary',
      type: 'income',
      amount: rupiah(5_000_000),
      name: 'Gaji',
      walletId: 'bank',
      categoryId: category('salary', 'income'),
      ...values,
    } as Partial<EntryInput>);
  const countRecords = async () => (await data.database.all('SELECT id FROM records')).length;

  beforeEach(async () => {
    data = await createTestData();
    await addBuiltInCategories(data);
    const lists = await listCategories(data);
    categoryIds = new Map(
      [...lists.expense, ...lists.income].map(({ id, type, builtInKey }) => [
        `${type} ${builtInKey}`,
        id,
      ]),
    );
    await addWallet('cash', 'Tunai', 100_000);
    await addWallet('bank', 'Rekening Utama', 1_000_000, { type: 'bank' });
  });

  describe('expense and income', () => {
    it('PRD 2.1: saves an expense and an income with all their values', async () => {
      await saveRecord(data, expense({ name: '  Kopi ' }));
      await saveRecord(data, income());
      expect(await getRecord(data, 'coffee')).toEqual({
        kind: 'expense',
        id: 'coffee',
        amount: rupiah(18_000),
        name: 'Kopi',
        date: today,
        timeZone: 'Asia/Jakarta',
        createdAt: data.now(),
        wallet: { id: 'cash', name: 'Tunai', type: 'cash' },
        category: {
          id: category('food'),
          type: 'expense',
          icon: 'food',
          builtInKey: 'food',
          name: null,
        },
      });
      expect(await getRecord(data, 'salary')).toMatchObject({
        kind: 'income',
        category: { builtInKey: 'salary' },
      });
      expect(await balanceOf('cash')).toEqual(rupiah(82_000));
      expect(await balanceOf('bank')).toEqual(rupiah(6_000_000));
      expect(await listHistory(data, 'record', 'coffee')).toMatchObject([
        { valueBefore: null, valueAfter: { name: 'Kopi', amount: 1_800_000 } },
      ]);
    });

    it('CAT-2, CAT-11, CAT-13: gives all problems together and saves nothing', async () => {
      const input = expense({ amount: rupiah(0), name: '   ', walletId: null, categoryId: null });
      await expect(saveRecord(data, input)).rejects.toMatchObject({
        code: 'input_invalid',
        message: 'input_invalid',
        problems: {
          amount: 'not_positive',
          name: 'empty',
          wallet: 'missing',
          category: 'missing',
        },
      });
      expect(await countRecords()).toBe(0);
    });

    it('CAT-13: refuses an income without a category, and only that', async () => {
      const error = await saveRecord(data, income({ categoryId: null })).catch(
        (reason: unknown) => reason,
      );
      expect(error).toHaveProperty('problems.category', 'missing');
      expect(error).not.toHaveProperty('problems.amount', expect.anything());
    });

    it('CAT-2: refuses an amount above the limit', async () => {
      const input = expense({ amount: money(99_999_999_999_901) });
      await expect(saveRecord(data, input)).rejects.toHaveProperty('problems.amount', 'too_large');
      await saveRecord(data, expense({ amount: rupiah(999_999_999_999) }));
      expect(await balanceOf('cash')).toEqual(rupiah(-999_999_899_999));
    });

    it('CAT-11: accepts a name of 50 characters and refuses a name of 51', async () => {
      const longest = 'Belanja bulanan keluarga di Pasar Minggu dan Depok';
      const tooLong = 'Belanja bulanan keluarga di Pasar Minggu dan Blok M';
      await expect(saveRecord(data, expense({ name: tooLong }))).rejects.toHaveProperty(
        'problems.name',
        'too_long',
      );
      await saveRecord(data, expense({ name: longest }));
      expect(await getRecord(data, 'coffee')).toMatchObject({ name: longest });
    });

    it('CAT-8: two saves with one id make one record', async () => {
      await Promise.all([saveRecord(data, expense()), saveRecord(data, expense())]);
      expect(await countRecords()).toBe(1);
      expect(await balanceOf('cash')).toEqual(rupiah(82_000));
      expect(await listHistory(data, 'record', 'coffee')).toHaveLength(1);
    });

    it('permits two records with the same name', async () => {
      await saveRecord(data, expense());
      await saveRecord(data, expense({ id: 'second' }));
      expect(await balanceOf('cash')).toEqual(rupiah(64_000));
    });

    it('refuses an unknown or archived wallet or category', async () => {
      const unknownWallet = expense({ walletId: 'none' });
      await expect(saveRecord(data, unknownWallet)).rejects.toThrow('wallet_not_found');
      const wrongList = expense({ categoryId: category('salary', 'income') });
      await expect(saveRecord(data, wrongList)).rejects.toThrow('category_not_found');
      await data.database.run("UPDATE wallets SET archived_at = 1 WHERE id = 'bank'");
      await expect(saveRecord(data, income())).rejects.toThrow('wallet_archived');
      await data.database.run('UPDATE categories SET archived_at = 1');
      await expect(saveRecord(data, expense())).rejects.toThrow('category_archived');
      expect(await countRecords()).toBe(0);
    });

    it('UMUM-5: an error in the write changes nothing', async () => {
      await data.database.run(`CREATE TRIGGER stop_history BEFORE INSERT ON change_log
        BEGIN SELECT RAISE(ABORT, 'stopped'); END`);
      await expect(saveRecord(data, expense())).rejects.toThrow();
      expect(await countRecords()).toBe(0);
      expect(await balanceOf('cash')).toEqual(rupiah(100_000));
    });
  });
});
