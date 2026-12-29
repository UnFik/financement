import { builtInCategories, type BuiltInNames } from '@/data/categories/builtInCategories';
import {
  addBuiltInCategories,
  archiveCategory,
  changeCategory,
  listCategories,
} from '@/data/categories/categoryRepository';
import type { BuiltInCategoryKey, EntryInput, TransferInput } from '@/data/types';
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
      const createdAt = data.now();
      await saveRecord(data, expense({ name: '  Kopi ' }));
      await saveRecord(data, income());
      expect(await getRecord(data, 'coffee')).toEqual({
        kind: 'expense',
        id: 'coffee',
        amount: rupiah(18_000),
        name: 'Kopi',
        date: today,
        timeZone: 'Asia/Jakarta',
        createdAt,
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

  describe('transfer', () => {
    const transfer = (values: Partial<TransferInput> = {}): TransferInput => ({
      id: 'transfer',
      type: 'transfer',
      amount: rupiah(50_000),
      name: 'Tarik tunai',
      date: today,
      walletId: 'bank',
      destinationWalletId: 'cash',
      fee: null,
      ...values,
    });
    const readFees = () =>
      data.database.all<{ id: string; amount: number; category_id: string }>(
        'SELECT id, amount, category_id FROM records WHERE transfer_id IS NOT NULL',
      );
    const feeOf = async () => getRecord(data, (await readFees())[0]?.id ?? '');

    it('CAT-3: moves the same amount between two wallets', async () => {
      await saveRecord(data, transfer());
      expect(await balanceOf('bank')).toEqual(rupiah(950_000));
      expect(await balanceOf('cash')).toEqual(rupiah(150_000));
      expect(await countRecords()).toBe(1);
      expect(await getRecord(data, 'transfer')).toMatchObject({
        kind: 'transfer',
        name: 'Tarik tunai',
        wallet: { name: 'Rekening Utama' },
        destinationWallet: { id: 'cash', name: 'Tunai', type: 'cash' },
        fee: null,
      });
    });

    it('CAT-4: the source pays the fee, which is an expense with a link', async () => {
      await saveRecord(data, transfer({ fee: rupiah(2_500) }));
      expect(await balanceOf('bank')).toEqual(rupiah(947_500));
      expect(await balanceOf('cash')).toEqual(rupiah(150_000));
      expect(await getRecord(data, 'transfer')).toMatchObject({ fee: rupiah(2_500) });
      expect(await feeOf()).toMatchObject({
        kind: 'fee',
        transferId: 'transfer',
        amount: rupiah(2_500),
        date: today,
        category: { builtInKey: 'fee', name: null },
      });
    });

    it('CAT-13: the fee keeps its category after a new name and an archive', async () => {
      const id = category('fee');
      const names = Object.fromEntries(
        builtInCategories.map(({ key }) => [key, key]),
      ) as BuiltInNames;
      await changeCategory(data, { id, name: 'Biaya bank', icon: 'fee' }, names);
      await archiveCategory(data, id);
      await saveRecord(data, transfer({ fee: rupiah(2_500) }));
      expect(await feeOf()).toMatchObject({ category: { id, name: 'Biaya bank' } });
    });

    it('CAT-8: two saves make one transfer and one fee', async () => {
      const input = transfer({ fee: rupiah(2_500) });
      await Promise.all([saveRecord(data, input), saveRecord(data, input)]);
      expect(await countRecords()).toBe(2);
    });

    it('PRD 4.3: refuses the same wallet two times, and gives all problems together', async () => {
      const input = transfer({
        amount: rupiah(0),
        name: '',
        destinationWalletId: 'bank',
        fee: rupiah(-1),
      });
      await expect(saveRecord(data, input)).rejects.toHaveProperty('problems', {
        amount: 'not_positive',
        name: 'empty',
        destinationWallet: 'same_wallet',
        fee: 'not_positive',
      });
      await expect(
        saveRecord(data, transfer({ destinationWalletId: null })),
      ).rejects.toHaveProperty('problems.destinationWallet', 'missing');
      expect(await countRecords()).toBe(0);
    });

    it('CAT-4: a fee of Rp 0 is no fee', async () => {
      await saveRecord(data, transfer({ fee: rupiah(0) }));
      expect(await countRecords()).toBe(1);
    });

    it('PRD 4.3: a stop before the fee is saved changes nothing', async () => {
      await data.database.run(`CREATE TRIGGER stop_fee BEFORE INSERT ON records
        WHEN NEW.transfer_id IS NOT NULL BEGIN SELECT RAISE(ABORT, 'stopped'); END`);
      await expect(saveRecord(data, transfer({ fee: rupiah(2_500) }))).rejects.toThrow();
      expect(await countRecords()).toBe(0);
      expect(await balanceOf('bank')).toEqual(rupiah(1_000_000));
      expect(await balanceOf('cash')).toEqual(rupiah(100_000));
    });

    it('CAT-10: the payment of a credit card makes no second expense', async () => {
      await addWallet('card', 'Kartu pribadi', 500_000, { type: 'credit_card' });
      await saveRecord(data, expense({ amount: rupiah(100_000), walletId: 'card' }));
      expect(await balanceOf('card')).toEqual(rupiah(-600_000));
      await saveRecord(
        data,
        transfer({ amount: rupiah(600_000), destinationWalletId: 'card', name: 'Bayar kartu' }),
      );
      expect(await balanceOf('card')).toEqual(rupiah(0));
      expect(await balanceOf('bank')).toEqual(rupiah(400_000));
      const expenses = await data.database.all("SELECT id FROM records WHERE type = 'expense'");
      expect(expenses).toHaveLength(1);
    });
  });
});
