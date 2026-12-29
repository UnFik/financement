import { screen } from '@testing-library/react-native';
import { archiveCategory } from '@/data/categories/categoryRepository';
import { saveRecord } from '@/data/records/recordRepository';
import { saveRefund } from '@/data/records/refunds';
import type { BuiltInCategoryKey } from '@/data/types';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import type { BudgetFixtures } from '@/test/budgetFixtures';
import { expectPath, press, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

const page = ({ category }: BudgetFixtures, key: BuiltInCategoryKey, start = '2026-12-01') =>
  `/budgets/${category(key)}?period=${start}`;

it('ANG-1: a tap on a card opens a category over its limit', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await spend(fixtures, 'food', 2_480_000);
  await spend(fixtures, 'food', 200_000);
  await startApp(fixtures.data, '/budgets');

  await press(/^Makan & Minum, ! 107%/);

  await expectPath(/^\/budgets\/(?!limit)/);
  expect(
    await screen.findByLabelText(
      'Makan & Minum, ! Melebihi batas · 107%, Lebih Rp 180.000, Terpakai Rp 2.680.000 dari Rp 2.500.000',
    ),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: /^food-2480000,.*−Rp\s2\.480\.000/ }),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^food-200000,.*−Rp\s200\.000/ })).toBeOnTheScreen();

  await press('Ubah batas');
  await expectPath(/^\/budgets\/limit$/);
});

it('R-4.1: shows only the part of a split, a refund, and no transfer', async () => {
  const fixtures = await createBudgetApp();
  const { data, expense, transfer, category, addWallet } = fixtures;
  await addWallet('bank', 1_000_000, { name: 'Bank', type: 'bank' });
  await fixtures.limit('house', 500_000);
  await spend(fixtures, 'house', 200_000);
  await saveRecord(
    data,
    expense({
      id: 'split',
      name: 'Belanja dapur',
      amount: rupiah(100_000),
      parts: [
        { categoryId: category('food'), amount: rupiah(70_000) },
        { categoryId: category('house'), amount: rupiah(30_000) },
      ],
    }),
  );
  await saveRefund(data, {
    id: 'refund',
    expenseId: 'house-200000',
    categoryId: category('house'),
    amount: rupiah(50_000),
    date: parseLocalDate('2026-12-21'),
  });
  await saveRecord(data, transfer({ amount: rupiah(500_000) }));
  await startApp(data, page(fixtures, 'house'));

  expect(await screen.findByLabelText(/Terpakai Rp 180\.000 dari Rp 500\.000$/)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^house-200000,.*−Rp\s200\.000/ })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^Belanja dapur,.*−Rp\s30\.000/ })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: /Dana kembali · Tunai.*\+Rp\s50\.000/ }),
  ).toBeOnTheScreen();
  expect(screen.queryByText('Tarik tunai')).toBeNull();
});

it('CAT-7: says that a category is archived', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('entertainment', 1_000_000);
  await archiveCategory(fixtures.data, fixtures.category('entertainment'));
  await startApp(fixtures.data, page(fixtures, 'entertainment'));

  expect(await screen.findByText('Diarsipkan')).toBeOnTheScreen();
});

it('ANG-7, ANG-12: a past period offers no change and no deletion', async () => {
  const fixtures = await createBudgetApp();
  fixtures.data.setNow('2026-11-10T09:00:00+07:00');
  await fixtures.limit('entertainment', 750_000, parseLocalDate('2026-11-01'));
  fixtures.data.setNow('2026-12-21T09:00:00+07:00');
  await startApp(fixtures.data, page(fixtures, 'entertainment', '2026-11-01'));

  expect(
    await screen.findByText(
      'Periode ini sudah selesai, jadi batasnya tidak bisa diubah atau dihapus.',
    ),
  ).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Ubah batas' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Hapus batas' })).toBeNull();
});
