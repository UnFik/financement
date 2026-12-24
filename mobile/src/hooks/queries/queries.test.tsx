import { onlineManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { addBuiltInCategories } from '@/data/categories/categoryRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import {
  useArchiveCategory,
  useAddCategory,
  useCategories,
  useChangeCategory,
} from './useCategories';
import { useCompleteIntroduction, useIntroduction, useSkipIntroduction } from './useIntroduction';
import {
  useHasRecords,
  usePeriodTotals,
  useRecord,
  useRecords,
  useSaveRecord,
  useWalletTotals,
} from './useRecords';
import {
  useChangeWallet,
  useCreateWallet,
  useDefaultWallets,
  useFirstRecordDate,
  useWallet,
  useWalletCalculation,
  useWallets,
} from './useWallets';

const today = parseLocalDate('2026-12-21');
const month = periodOf(today, 1);
const fixedNames = { fee: 'Biaya transfer', adjustment: 'Penyesuaian saldo' };
const builtInNames = {
  food: 'Makan & Minum',
  shopping: 'Belanja',
  transport: 'Transportasi',
  entertainment: 'Hiburan',
  house: 'Rumah',
  health: 'Kesehatan',
  education: 'Pendidikan',
  fee: 'Biaya admin',
  salary: 'Gaji',
  bonus: 'Bonus',
  gift: 'Hadiah',
  other: 'Lainnya',
};
const wallet = (id: string) => ({
  id,
  name: id,
  type: 'cash' as const,
  shownOpeningBalance: rupiah(100_000),
  openingDate: today,
});

const useReads = () => ({
  wallets: useWallets().data,
  wallet: useWallet('cash').data,
  calculation: useWalletCalculation('cash').data,
  firstDate: useFirstRecordDate('cash').data,
  defaults: useDefaultWallets().data,
  records: useRecords({ search: 'kopi' }, fixedNames).data,
  record: useRecord('coffee').data,
  hasRecords: useHasRecords().data,
  totals: usePeriodTotals(month).data,
  walletTotals: useWalletTotals('cash', month).data,
  categories: useCategories().data,
  introduction: useIntroduction().data,
});

const useWrites = () => ({
  create: useCreateWallet().mutateAsync,
  change: useChangeWallet().mutateAsync,
  save: useSaveRecord().mutateAsync,
  addCategory: useAddCategory(builtInNames).mutateAsync,
  changeCategory: useChangeCategory(builtInNames).mutateAsync,
  archiveCategory: useArchiveCategory().mutateAsync,
  complete: useCompleteIntroduction().mutateAsync,
  skip: useSkipIntroduction().mutateAsync,
});

describe('queries and writes', () => {
  let data: TestData;

  const start = async () => {
    const { result } = await renderHook(() => ({ read: useReads(), write: useWrites() }), {
      wrapper: createWrapper(data),
    });
    await waitFor(() => expect(result.current.read.introduction).toBeDefined());
    await waitFor(() => expect(result.current.read.categories).toBeDefined());
    return {
      read: () => result.current.read,
      run: (write: (writes: ReturnType<typeof useWrites>) => Promise<unknown>) =>
        act(async () => {
          await write(result.current.write);
        }),
    };
  };

  beforeEach(async () => {
    onlineManager.setOnline(false);
    data = await createTestData();
    await addBuiltInCategories(data);
  });

  afterEach(() => onlineManager.setOnline(true));

  it('CAT-5, CAT-9: each query gives the new value after a write, without a network', async () => {
    const { read, run } = await start();
    await run((write) => write.create(wallet('cash')));
    expect(read()).toMatchObject({
      wallets: [{ id: 'cash', balance: rupiah(100_000) }],
      defaults: { walletIds: { expense: 'cash' } },
      record: null,
      hasRecords: false,
    });
    await run((write) =>
      write.save({
        id: 'coffee',
        type: 'expense',
        amount: rupiah(25_500),
        name: 'Kopi',
        date: today,
        walletId: 'cash',
        categoryId: read().categories?.expense[0]?.id ?? null,
      }),
    );
    expect(read()).toMatchObject({
      wallets: [{ balance: rupiah(74_500) }],
      wallet: { balance: rupiah(74_500) },
      calculation: { moneyOut: rupiah(25_500), balance: rupiah(74_500) },
      firstDate: today,
      records: { count: 1, total: rupiah(-25_500) },
      record: { name: 'Kopi' },
      hasRecords: true,
      totals: { moneyOut: rupiah(25_500) },
      walletTotals: { moneyOut: rupiah(25_500) },
    });
    await run((write) => write.change({ ...wallet('cash'), name: 'Tunai' }));
    expect(read()).toMatchObject({
      wallets: [{ name: 'Tunai' }],
      record: { wallet: { name: 'Tunai' } },
    });
  });

  it('gives the new categories after an addition, a change and an archive', async () => {
    const { read, run } = await start();
    await run((write) =>
      write.addCategory({ id: 'pet', type: 'expense', name: 'Kucing', icon: 'other' }),
    );
    expect(read().categories?.expense.at(-1)).toMatchObject({ name: 'Kucing' });
    await run((write) => write.changeCategory({ id: 'pet', name: 'Peliharaan', icon: 'other' }));
    expect(read().categories?.expense.at(-1)).toMatchObject({ name: 'Peliharaan' });
    await run((write) => write.archiveCategory('pet'));
    expect(read().categories?.archived).toMatchObject([{ id: 'pet' }]);
  });

  it('gives the end of the introduction after "Lewati" and after the first wallet', async () => {
    const first = await start();
    await first.run((write) => write.skip({ id: 'cash', name: 'Tunai' }));
    expect(first.read()).toMatchObject({
      introduction: { isComplete: true, showsDataWarning: true },
      wallet: { name: 'Tunai' },
    });
    data = await createTestData();
    const second = await start();
    await second.run((write) => write.complete(wallet('cash')));
    expect(second.read().introduction).toEqual({ isComplete: true, showsDataWarning: false });
  });

  it('keeps the error of a refused write for the screen', async () => {
    const { read, run } = await start();
    await run((write) =>
      expect(write.create({ ...wallet('cash'), name: '' })).rejects.toHaveProperty(
        'problems.name',
        'empty',
      ),
    );
    expect(read().wallets).toEqual([]);
  });
});
