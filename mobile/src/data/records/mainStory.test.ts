import { listCategories } from '@/data/categories/categoryRepository';
import { completeIntroduction } from '@/data/settings/introduction';
import { archiveWallet, listWallets } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import { personalBalance } from '@/domain/wallets/personalBalance';
import { createTestData, type TestData } from '@/test/createTestData';
import { saveAdjustment } from './adjustment';
import { createRecordFixtures, type RecordFixtures } from './recordFixtures';
import { listRecords } from './recordList';
import { changeRecord, saveRecord } from './recordRepository';
import { getPeriodTotals } from './recordTotals';
import { deleteRecord, restoreRecord } from './trash';

const today = parseLocalDate('2026-12-21');
const oldDay = parseLocalDate('2026-12-19');

describe('main story of stage 1', () => {
  let data: TestData;
  let fixtures: RecordFixtures;

  beforeEach(async () => {
    data = await createTestData();
    fixtures = await createRecordFixtures(data);
  });

  const numbers = async () => {
    const wallets = await listWallets(data);
    const { moneyIn, moneyOut } = await getPeriodTotals(data, periodOf(today, 1));
    const balanceOf = (id: string) => wallets.find((wallet) => wallet.id === id)?.balance.amount;
    return [
      balanceOf('cash'),
      balanceOf('bank'),
      personalBalance(wallets).amount,
      moneyIn.amount,
      moneyOut.amount,
    ];
  };
  const amounts = (...values: number[]) => values.map((value) => rupiah(value).amount);

  it('gives the correct numbers after each step', async () => {
    const { addWallet, category, expense, income, transfer } = fixtures;
    await completeIntroduction(data, {
      id: 'cash',
      name: 'Tunai',
      type: 'cash',
      shownOpeningBalance: rupiah(100_000),
      openingDate: today,
    });
    await addWallet('bank', 1_000_000, {
      name: 'Rekening Utama',
      type: 'bank',
      openingDate: today,
    });
    expect(await numbers()).toEqual(amounts(100_000, 1_000_000, 1_100_000, 0, 0));

    const meal = expense({ id: 'meal', name: 'Makan', amount: rupiah(25_500) });
    await saveRecord(data, meal);
    expect(await numbers()).toEqual(amounts(74_500, 1_000_000, 1_074_500, 0, 25_500));

    await saveRecord(data, income({ amount: rupiah(5_000_000), walletId: 'bank' }));
    expect(await numbers()).toEqual(amounts(74_500, 6_000_000, 6_074_500, 5_000_000, 25_500));

    await saveRecord(data, transfer({ fee: rupiah(2_500) }));
    expect(await numbers()).toEqual(amounts(124_500, 5_947_500, 6_072_000, 5_000_000, 28_000));

    const parts = [
      { categoryId: category('food'), amount: rupiah(70_000) },
      { categoryId: category('house'), amount: rupiah(30_000) },
    ];
    await saveRecord(
      data,
      expense({ id: 'kitchen', name: 'Belanja dapur', amount: rupiah(100_000), parts }),
    );
    expect(await numbers()).toEqual(amounts(24_500, 5_947_500, 5_972_000, 5_000_000, 128_000));

    await changeRecord(data, { ...meal, amount: rupiah(20_000) });
    const afterChange = amounts(30_000, 5_947_500, 5_977_500, 5_000_000, 122_500);
    expect(await numbers()).toEqual(afterChange);

    await deleteRecord(data, 'kitchen');
    expect(await numbers()).toEqual(amounts(130_000, 5_947_500, 6_077_500, 5_000_000, 22_500));
    await restoreRecord(data, 'kitchen');
    expect(await numbers()).toEqual(afterChange);

    await saveAdjustment(data, {
      id: 'adjustment',
      walletId: 'cash',
      shownRealBalance: rupiah(25_000),
    });
    expect(await numbers()).toEqual(amounts(25_000, 5_947_500, 5_972_500, 5_000_000, 122_500));

    const parking = expense({
      id: 'parking',
      name: 'Parkir',
      amount: rupiah(5_000),
      date: oldDay,
      categoryId: category('transport'),
    });
    await expect(saveRecord(data, parking)).rejects.toHaveProperty(
      'code',
      'date_before_opening_balance',
    );
    await saveRecord(data, { ...parking, movesOpeningBalance: true });
    await addWallet('old', 0, { name: 'Dompet lama', openingDate: today });
    await archiveWallet(data, 'old');
    expect(await numbers()).toEqual(amounts(25_000, 5_947_500, 5_972_500, 5_000_000, 127_500));

    const wallets = await listWallets(data);
    expect(wallets).toHaveLength(2);
    expect(wallets.find(({ id }) => id === 'cash')).toMatchObject({
      openingBalance: rupiah(105_000),
      openingDate: oldDay,
    });
    const names = { fee: 'Biaya transfer', adjustment: 'Penyesuaian saldo' };
    expect((await listRecords(data, {}, names)).days).toMatchObject([
      { date: today, total: rupiah(-122_500) },
      { date: oldDay, total: rupiah(-5_000) },
    ]);
    expect((await listCategories(data)).expense).toHaveLength(9);
  });
});
