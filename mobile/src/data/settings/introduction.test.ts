import { addBuiltInCategories, listCategories } from '@/data/categories/categoryRepository';
import { saveRecord } from '@/data/records/recordRepository';
import { listWallets } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { completeIntroduction, getIntroduction, skipIntroduction } from './introduction';

const today = parseLocalDate('2026-12-21');
const wallet = {
  id: 'first',
  name: 'Uang harian',
  type: 'cash',
  shownOpeningBalance: rupiah(500_000),
  openingDate: today,
} as const;
const cash = { id: 'first', name: 'Tunai' };

describe('introduction', () => {
  let data: TestData;
  const stopSettings = () =>
    data.database.run(`CREATE TRIGGER stop_settings BEFORE INSERT ON settings
      BEGIN SELECT RAISE(ABORT, 'stopped'); END`);

  beforeEach(async () => {
    data = await createTestData();
  });

  it('UMUM-2: is open at the first start', async () => {
    expect(await getIntroduction(data)).toEqual({ isComplete: false, showsDataWarning: false });
  });

  it('makes the first wallet and completes the introduction without the warning', async () => {
    await completeIntroduction(data, wallet);
    expect(await getIntroduction(data)).toEqual({ isComplete: true, showsDataWarning: false });
    expect(await listWallets(data)).toMatchObject([
      { name: 'Uang harian', balance: rupiah(500_000) },
    ]);
  });

  it('CAT-2: stays open when the wallet is refused', async () => {
    await expect(completeIntroduction(data, { ...wallet, name: '' })).rejects.toHaveProperty(
      'problems.name',
      'empty',
    );
    expect(await getIntroduction(data)).toMatchObject({ isComplete: false });
  });

  it('CAT-8: two calls of "Lewati" make one wallet "Tunai" with Rp 0', async () => {
    await Promise.all([skipIntroduction(data, cash), skipIntroduction(data, cash)]);
    await skipIntroduction(data, { id: 'second', name: 'Tunai' });
    expect(await listWallets(data)).toMatchObject([
      { name: 'Tunai', type: 'cash', balance: rupiah(0), openingDate: today },
    ]);
    expect(await getIntroduction(data)).toEqual({ isComplete: true, showsDataWarning: true });
  });

  it('PRD 5.1: the first saved record removes the warning', async () => {
    await skipIntroduction(data, cash);
    await addBuiltInCategories(data);
    await saveRecord(data, {
      id: 'coffee',
      type: 'expense',
      amount: rupiah(18_000),
      name: 'Kopi',
      date: today,
      walletId: 'first',
      categoryId: (await listCategories(data)).expense[0]?.id ?? '',
    });
    expect(await getIntroduction(data)).toEqual({ isComplete: true, showsDataWarning: false });
  });

  it('CAT-2: a stop in the write leaves the introduction open and makes no wallet', async () => {
    await stopSettings();
    await expect(skipIntroduction(data, cash)).rejects.toThrow();
    await expect(completeIntroduction(data, wallet)).rejects.toThrow();
    expect(await listWallets(data)).toEqual([]);
    expect(await getIntroduction(data)).toMatchObject({ isComplete: false });
  });
});
