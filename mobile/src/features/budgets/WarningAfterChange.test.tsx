import { screen, waitFor, within } from '@testing-library/react-native';
import { PermissionsAndroid } from 'react-native';
import { deleteRecord } from '@/data/records/trash';
import type { BudgetFixtures } from '@/test/budgetFixtures';
import { choose, enterText, expectPath, press, pressKeys, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';
import { topPage } from '@/test/topPage';

const open = (fixtures: BudgetFixtures, url = '/') => startApp(fixtures.data, url);

async function hiburan(...used: number[]) {
  const fixtures = await createBudgetApp();
  await fixtures.limit('entertainment', 1_000_000);
  for (const amount of used) await spend(fixtures, 'entertainment', amount);
  return fixtures;
}

it('ANG-2: warns once for the two categories of a split expense', async () => {
  const permission = jest.spyOn(PermissionsAndroid, 'request');
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 1_000_000);
  await fixtures.limit('house', 300_000);
  await spend(fixtures, 'food', 750_000);
  await spend(fixtures, 'house', 220_000);
  await open(fixtures);

  await press('Catat transaksi');
  await pressKeys('1', '0', '0', '000');
  await enterText('Nama', 'Contoh');
  await press('Kategori, Pilih kategori');
  await choose(/^Makan & Minum/);
  await press(/^Kategori, /);
  await press(/^Bagi ke beberapa kategori/);
  await press('Nominal Makan & Minum, Isi nominal');
  await pressKeys('7', '0', '000', 'Simpan');
  await press('Tambah kategori');
  await choose(/^Rumah/);
  await pressKeys('3', '0', '000', 'Simpan');
  await press('Simpan');
  await press('Simpan');

  expect(await screen.findByText('2 kategori hampir habis')).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: /^Makan & Minum, 82% · Sisa Rp\s180\.000$/ }),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^Rumah, 83% · Sisa Rp\s50\.000$/ })).toBeOnTheScreen();
  expect(permission).not.toHaveBeenCalled();
});

it('ANG-2: warns after the change of a record', async () => {
  const fixtures = await hiburan(750_000);
  await open(fixtures, '/records');

  await press(/^entertainment-750000/);
  await press('Ubah transaksi');
  await press(/^Nominal, /);
  await pressKeys(...Array<string>(6).fill('Hapus angka'), '8', '5', '0', '000', 'Simpan');
  await press('Simpan perubahan');

  expect(await screen.findByText('Hiburan sudah 85%')).toBeOnTheScreen();
  await expectPath(/^\/records\/entertainment-750000$/);
});

it('ANG-2: warns after a restore from the trash', async () => {
  const fixtures = await hiburan(850_000);
  await deleteRecord(fixtures.data, 'entertainment-850000');
  await fixtures.data.database.write((sql) => sql.run('DELETE FROM budget_warnings'));
  await open(fixtures, '/trash');

  await press('Pulihkan entertainment-850000');

  expect(await screen.findByText('Hiburan sudah 85%')).toBeOnTheScreen();
  await expectPath(/^\/records$/);
});

it('ANG-2: warns after a move fills the source', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('house', 300_000);
  await spend(fixtures, 'food', 2_680_000);
  await spend(fixtures, 'house', 120_000);
  await open(fixtures, '/budgets');

  await press('Tutup Rp 180.000 dari Rumah');
  await press('Pindahkan Rp 180.000');

  expect(await screen.findByText('Rumah sudah 100%')).toBeOnTheScreen();
  await waitFor(() => expect(within(topPage()).getByText('Batas dipindah')).toBeOnTheScreen());
});
