import { addBuiltInCategories, listCategories } from '@/data/categories/categoryRepository';
import { saveRecord } from '@/data/records/recordRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { personalBalance } from '@/domain/wallets/personalBalance';
import { toShownBalance } from '@/domain/wallets/walletType';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWallet, getWallet, listWallets, type WalletInput } from './walletRepository';
import { getWalletCalculation } from './walletTotals';

const today = parseLocalDate('2026-12-21');

describe('walletTotals', () => {
  let data: TestData;
  let categoryId: { expense: string; income: string };
  const addWallet = (whole: number, values: Partial<WalletInput> = {}) =>
    createWallet(data, {
      id: 'cash',
      name: 'Tunai',
      type: 'cash',
      shownOpeningBalance: rupiah(whole),
      openingDate: today,
      ...values,
    });
  const save = (type: 'expense' | 'income', whole: number, walletId = 'cash') =>
    saveRecord(data, {
      id: data.newId(),
      type,
      amount: rupiah(whole),
      name: 'Makan',
      date: today,
      walletId,
      categoryId: categoryId[type],
    });
  const balanceOf = async (id = 'cash') => (await getWallet(data, id))?.balance;

  beforeEach(async () => {
    data = await createTestData();
    await addBuiltInCategories(data);
    const { expense, income } = await listCategories(data);
    categoryId = { expense: expense[0]?.id ?? '', income: income[0]?.id ?? '' };
  });

  it('CAT-1: calculates the balance from the opening balance and the records', async () => {
    await addWallet(100_000);
    await save('expense', 25_500);
    expect(await balanceOf()).toEqual(rupiah(74_500));
    expect(await getWalletCalculation(data, 'cash')).toEqual({
      openingBalance: rupiah(100_000),
      openingDate: today,
      moneyIn: rupiah(0),
      moneyOut: rupiah(25_500),
      adjustments: rupiah(0),
      balance: rupiah(74_500),
    });
    await save('income', 50_000);
    expect(await balanceOf()).toEqual(rupiah(124_500));
    expect(await getWalletCalculation(data, 'cash')).toMatchObject({ moneyIn: rupiah(50_000) });
  });

  it('PRD 4.4: accepts a balance below zero', async () => {
    await addWallet(10_000);
    await save('expense', 25_500);
    expect(await balanceOf()).toEqual(rupiah(-15_500));
  });

  it('UANG-1: ten equal expenses give an exact balance', async () => {
    await addWallet(1_000_000);
    for (let count = 0; count < 10; count += 1) await save('expense', 25_500);
    expect(await balanceOf()).toEqual(rupiah(745_000));
  });

  it('KAY-1: a purchase with a credit card changes the owed amount only', async () => {
    await addWallet(28_400_000);
    await addWallet(500_000, { id: 'card', name: 'Kartu pribadi', type: 'credit_card' });
    expect(personalBalance(await listWallets(data))).toEqual(rupiah(28_400_000));
    await save('expense', 100_000, 'card');
    expect(personalBalance(await listWallets(data))).toEqual(rupiah(28_400_000));
    const card = await getWallet(data, 'card');
    expect(card && toShownBalance(card.type, card.balance)).toEqual(rupiah(600_000));
  });

  it('gives an error for an unknown wallet', async () => {
    await expect(getWalletCalculation(data, 'none')).rejects.toThrow('wallet_not_found');
  });
});
