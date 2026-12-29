import { screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { choose, enterText, expectPath, press, pressKeys, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';
import type { BudgetFixtures } from '@/test/budgetFixtures';

async function saveExpense(category: RegExp, ...keys: string[]) {
  await press('Catat transaksi');
  await pressKeys(...keys);
  await enterText('Nama', 'Contoh');
  await press('Kategori, Pilih kategori');
  await choose(category);
  await press('Simpan');
  await screen.findByRole('button', { name: 'Selesai' });
}

async function open(fixtures: BudgetFixtures, url = '/') {
  await startApp(fixtures.data, url);
}

async function hiburan(used: number) {
  const fixtures = await createBudgetApp();
  await fixtures.limit('entertainment', 1_000_000);
  await spend(fixtures, 'entertainment', used);
  return fixtures;
}

const title = (text: string) => screen.findByText(text);

it('ANG-2: warns once at 80% after a save, and opens the category', async () => {
  const fixtures = await hiburan(750_000);
  await open(fixtures);

  await saveExpense(/^Hiburan/, '5', '0', '000');

  expect(await title('Hiburan sudah 80%')).toBeOnTheScreen();
  expect(screen.getByText('Sisa Rp 200.000 sampai 31 Des.')).toBeOnTheScreen();
  await press('Lihat kategori');
  await expectPath(/^\/budgets\//);
});

it('ANG-2: closes the warning, and gives no second warning', async () => {
  const fixtures = await hiburan(750_000);
  await open(fixtures);
  await saveExpense(/^Hiburan/, '5', '0', '000');

  await press('Tutup');
  await waitFor(() => expect(screen.queryByText('Hiburan sudah 80%')).toBeNull());
  await press('Selesai');
  await saveExpense(/^Hiburan/, '3', '0', '000');

  expect(screen.queryByText(/^Hiburan sudah/)).toBeNull();
  await press('Selesai');
  await saveExpense(/^Hiburan/, '1', '7', '0', '000');
  expect(await title('Hiburan sudah 100%')).toBeOnTheScreen();
  expect(screen.getByText('Sisa Rp 0 sampai 31 Des.')).toBeOnTheScreen();
});

it('ANG-3: gives only the 100% warning for a jump over the two thresholds', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 1_000_000);
  await spend(fixtures, 'food', 700_000);
  await open(fixtures);

  await saveExpense(/^Makan & Minum/, '3', '5', '0', '000');

  expect(await title('Makan & Minum sudah 105%')).toBeOnTheScreen();
  expect(screen.getByText('Lebih Rp 50.000 dari batas.')).toBeOnTheScreen();
  expect(screen.queryByText(/sudah 80%/)).toBeNull();
});

it('ANG-11: warns at 100% only when a lower limit passes the use', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('transport', 1_200_000);
  await spend(fixtures, 'transport', 860_000);
  await open(fixtures, '/budgets');

  await press(/^Transportasi/);
  await press('Ubah batas');
  await press('Batas, Rp 1.200.000');
  await pressKeys(...Array<string>(7).fill('Hapus angka'), '8', '0', '0', '000');
  await press('Simpan');
  await press('Simpan batas');

  expect(await title('Transportasi sudah 108%')).toBeOnTheScreen();
  expect(screen.getByText('Lebih Rp 60.000 dari batas.')).toBeOnTheScreen();
});

it('ANG-2: tells about two categories together, and speaks both', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 1_000_000);
  await fixtures.limit('house', 300_000);
  await spend(fixtures, 'food', 820_000);
  await spend(fixtures, 'house', 250_000);
  const ids = (await fixtures.read()).budgets.map(({ category }) => category.id);

  await open(fixtures, `/budgets?warned=${ids.join(',')}`);

  expect(await title('2 kategori hampir habis')).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: /, 8[23]% · Sisa Rp (180|50)\.000$/ })).toHaveLength(
    2,
  );
  expect(announce).toHaveBeenCalledWith(
    expect.stringMatching(/^2 kategori hampir habis\./),
    expect.anything(),
  );
});
