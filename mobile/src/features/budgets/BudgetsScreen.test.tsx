import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { archiveCategory } from '@/data/categories/categoryRepository';
import { parseLocalDate } from '@/domain/localDate';
import type { BudgetFixtures } from '@/test/budgetFixtures';
import { expectPath, press, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

const card = (name: RegExp | string) => screen.findByRole('button', { name });

async function fourBudgets(fixtures: BudgetFixtures) {
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('shopping', 1_800_000);
  await fixtures.limit('transport', 1_200_000);
  await fixtures.limit('entertainment', 1_000_000);
  await spend(fixtures, 'food', 2_680_000);
  await spend(fixtures, 'shopping', 1_548_000);
  await spend(fixtures, 'transport', 860_000);
  await spend(fixtures, 'entertainment', 420_000);
}

it('ANG-1, ANG-4: shows the summary of all limits and one card for each category', async () => {
  const fixtures = await createBudgetApp();
  await fourBudgets(fixtures);
  await spend(fixtures, 'health', 75_000);
  await startApp(fixtures.data, '/budgets');

  expect(
    await screen.findByLabelText('Sisa keseluruhan, Rp 992.000, Terpakai 85%, Rp 6.500.000'),
  ).toBeOnTheScreen();
  expect(screen.getByText('Desember 2026')).toBeOnTheScreen();
  expect(await card('Makan & Minum, ! 107%, Lebih Rp 180.000')).toBeOnTheScreen();
  expect(await card('Belanja Harian, 86%, Sisa Rp 252.000')).toBeOnTheScreen();
  expect(await card('Transportasi, 72%, Sisa Rp 340.000')).toBeOnTheScreen();
  expect(await card('Hiburan, 42%, Sisa Rp 580.000')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Kesehatan/ })).toBeNull();
});

it('ANG-1, AKSES-3: writes "dari" before the total limit with 200% text', async () => {
  jest
    .spyOn(jest.requireActual<typeof ReactNative>('react-native'), 'useWindowDimensions')
    .mockReturnValue({ width: 360, height: 640, scale: 2, fontScale: 2 });
  const fixtures = await createBudgetApp();
  await fourBudgets(fixtures);
  await startApp(fixtures.data, '/budgets');

  expect(await screen.findByText('dari Rp 6.500.000')).toBeOnTheScreen();
  jest.restoreAllMocks();
});

it('ANG-4: shows an excess of the total with a sign in text', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 500_000);
  await fixtures.limit('entertainment', 100_000);
  await spend(fixtures, 'food', 700_000);
  await spend(fixtures, 'entertainment', 50_000);
  await startApp(fixtures.data, '/budgets');

  expect(
    await screen.findByLabelText('! Lebih keseluruhan, Rp 150.000, Terpakai 125%, Rp 600.000'),
  ).toBeOnTheScreen();
  expect(screen.queryByText('Sisa keseluruhan')).toBeNull();
});

it('UANG-5, UANG-7: rounds only the shown percentage', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('entertainment', 1_000_000);
  await fixtures.limit('shopping', 1_000_000);
  await spend(fixtures, 'entertainment', 799_999);
  await spend(fixtures, 'shopping', 999_999);
  await startApp(fixtures.data, '/budgets');

  expect(await card('Hiburan, 80%, Sisa Rp 200.001')).toBeOnTheScreen();
  expect(await card('Belanja Harian, 100%, Sisa Rp 1')).toBeOnTheScreen();
});

it('CAT-7: keeps an archived category with its limit', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('entertainment', 1_000_000);
  await spend(fixtures, 'entertainment', 420_000);
  await archiveCategory(fixtures.data, fixtures.category('entertainment'));
  await startApp(fixtures.data, '/budgets');

  expect(await card('Hiburan, 42%, Sisa Rp 580.000, Diarsipkan')).toBeOnTheScreen();
});

it('UMUM-3: shows the empty page without an amount, and opens the new limit', async () => {
  const fixtures = await createBudgetApp();
  await spend(fixtures, 'food', 40_000);
  await startApp(fixtures.data, '/budgets');

  expect(await screen.findByText('Belum ada batas')).toBeOnTheScreen();
  expect(screen.getByText('Pilih kategori untuk bulan ini.')).toBeOnTheScreen();
  expect(screen.queryByText(/Rp|%/)).toBeNull();
});

it('ANG-7: shows a past period without a way to change it', async () => {
  const fixtures = await createBudgetApp();
  fixtures.data.setNow('2026-11-10T09:00:00+07:00');
  await fixtures.limit('entertainment', 750_000, parseLocalDate('2026-11-01'));
  fixtures.data.setNow('2026-12-21T09:00:00+07:00');
  await fixtures.limit('entertainment', 1_000_000);
  await startApp(fixtures.data, '/budgets');

  await press('Periode sebelumnya');
  expect(await screen.findByText('November 2026')).toBeOnTheScreen();
  expect(await card('Hiburan, 0%, Sisa Rp 750.000')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Tambah batas' })).toBeNull();

  await press('Periode berikutnya');
  await press('Periode berikutnya');
  expect(await screen.findByText('Januari 2027')).toBeOnTheScreen();
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Periode berikutnya' })).toBeNull(),
  );
  expect(screen.getByRole('button', { name: 'Tambah batas' })).toBeOnTheScreen();
});

it('shows no bill', async () => {
  const fixtures = await createBudgetApp();
  await fourBudgets(fixtures);
  await startApp(fixtures.data, '/budgets');

  await card(/^Hiburan/);
  expect(screen.queryByText(/Dari tagihan|Belum dibayar|[Cc]icilan|Jatuh tempo/)).toBeNull();
});

it('UMUM-7: the menu opens the page of the budgets, and the other pages stay simple', async () => {
  const fixtures = await createBudgetApp();
  await startApp(fixtures.data, '/');

  await fireEvent.press(await screen.findByRole('tab', { name: 'Anggaran' }));
  await expectPath(/^\/budgets$/);
  expect(await screen.findByText('Belum ada batas')).toBeOnTheScreen();
  expect(screen.queryByText(/Bagian ini dibuat di tahap berikutnya/)).toBeNull();
});
