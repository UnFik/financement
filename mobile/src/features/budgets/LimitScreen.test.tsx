import { act, screen, waitFor } from '@testing-library/react-native';
import { listCategories } from '@/data/categories/categoryRepository';
import { parseLocalDate } from '@/domain/localDate';
import type { BudgetFixtures } from '@/test/budgetFixtures';
import { choose, expectPath, press, pressKeys, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

const limitRows = (fixtures: BudgetFixtures) =>
  fixtures.rows('SELECT * FROM limits WHERE deleted_at IS NULL');

const card = (name: RegExp | string) => screen.findByRole('button', { name });

async function typeAmount(...keys: string[]) {
  await press(/^Batas, /);
  await pressKeys(...keys);
  await press('Simpan');
}

async function selectCategory(name: string) {
  await press(/^Kategori, /);
  await choose(name);
}

it('UMUM-3: adds the first limit from the empty page and says that it is saved', async () => {
  const fixtures = await createBudgetApp();
  await spend(fixtures, 'entertainment', 420_000);
  await startApp(fixtures.data, '/budgets');

  await press('Atur batas');
  await expectPath(/^\/budgets\/limit$/);
  expect(await card('Batas, Rp 0')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Kategori, Pilih kategori' })).toBeOnTheScreen();

  await selectCategory('Hiburan');
  expect(await screen.findByText('Sudah terpakai Rp 420.000 periode ini.')).toBeOnTheScreen();
  await typeAmount('1', '000', '000');
  await press('Simpan batas');

  await expectPath(/^\/budgets$/);
  expect(await card('Hiburan, 42%, Sisa Rp 580.000')).toBeOnTheScreen();
  expect(screen.getByText('Batas tersimpan')).toBeOnTheScreen();
  await press('Tutup');
  await waitFor(() => expect(screen.queryByText('Batas tersimpan')).toBeNull());
});

it('ANG-1: shows a message at an empty field, and saves no limit', async () => {
  const fixtures = await createBudgetApp();
  await startApp(fixtures.data, '/budgets/limit');

  await press('Simpan batas');

  expect(await screen.findByText('Isi batas dengan angka lebih dari 0.')).toBeOnTheScreen();
  expect(screen.getByText('Pilih kategori.')).toBeOnTheScreen();
  expect(await limitRows(fixtures)).toHaveLength(0);
});

it('ANG-1: offers no income category', async () => {
  const fixtures = await createBudgetApp();
  const { income } = await listCategories(fixtures.data);
  await startApp(fixtures.data, '/budgets/limit');

  await press(/^Kategori, /);
  await screen.findByRole('radio', { name: 'Hiburan' });
  expect(income.length).toBeGreaterThan(0);
  expect(screen.queryByRole('radio', { name: 'Gaji' })).toBeNull();
});

it('ANG-9: opens the change of the limit for a category that has one', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await spend(fixtures, 'food', 2_680_000);
  await startApp(fixtures.data, '/budgets');

  await press('Tambah batas');
  await selectCategory('Makan & Minum');

  expect(await screen.findByRole('header', { name: 'Ubah batas' })).toBeOnTheScreen();
  expect(await card('Batas, Rp 2.500.000')).toBeOnTheScreen();
  expect(screen.getByText('! Sudah terpakai 107%')).toBeOnTheScreen();
  expect(screen.getByText('Rp 2.680.000 periode ini')).toBeOnTheScreen();
  expect(screen.getByText('Lebih Rp 180.000')).toBeOnTheScreen();
  expect(
    screen.getByText('Makan & Minum sudah punya batas. Kamu mengubah batas itu.'),
  ).toBeOnTheScreen();
  await press('Simpan batas');
  await expectPath(/^\/budgets$/);
  expect(await limitRows(fixtures)).toHaveLength(1);
});

it('ANG-9: two fast taps make one limit', async () => {
  const fixtures = await createBudgetApp();
  await startApp(fixtures.data, '/budgets/limit');

  await selectCategory('Hiburan');
  await typeAmount('5', '000');
  await screen.findByRole('button', { name: 'Batas, Rp 5.000' });
  const { write } = fixtures.data.database;
  let start = () => {};
  const isStarted = new Promise<void>((resolve) => {
    start = resolve;
  });
  jest.spyOn(fixtures.data.database, 'write').mockImplementation(async (work) => {
    await isStarted;
    return write(work);
  });
  await press('Simpan batas');
  await press('Simpan batas');
  await act(async () => start());

  await expectPath(/^\/budgets$/);
  expect(await limitRows(fixtures)).toHaveLength(1);
});

it('ANG-7: adds a limit for the next period without a change of the current one', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 1_000_000);
  await startApp(fixtures.data, '/budgets/limit');

  await press(/^Periode, /);
  await choose('Januari 2027');
  await selectCategory('Makan & Minum');
  await typeAmount('1', '5', '0', '0', '000');
  await press('Simpan batas');

  expect(
    await screen.findByLabelText('Sisa keseluruhan, Rp 1.500.000, Terpakai 0%, Rp 1.500.000'),
  ).toBeOnTheScreen();
  expect((await fixtures.card('food'))?.limit).toBe(1_000_000);
});

it('ANG-7: copies the limits of the period before after a confirmation', async () => {
  const fixtures = await createBudgetApp();
  fixtures.data.setNow('2026-11-10T09:00:00+07:00');
  await fixtures.limit('entertainment', 1_000_000, parseLocalDate('2026-11-01'));
  fixtures.data.setNow('2026-12-21T09:00:00+07:00');
  await startApp(fixtures.data, '/budgets/limit');

  await press('Salin dari bulan lalu');
  expect(await screen.findByText('Salin batas dari bulan lalu?')).toBeOnTheScreen();
  expect(screen.getByText('Riwayat bulan lalu tetap sama.')).toBeOnTheScreen();
  expect(screen.getByText('November 2026')).toBeOnTheScreen();
  await press('Batal');
  expect(await limitRows(fixtures)).toHaveLength(1);

  await press('Salin dari bulan lalu');
  await press('Salin batas');

  await expectPath(/^\/budgets$/);
  expect(await card('Hiburan, 0%, Sisa Rp 1.000.000')).toBeOnTheScreen();
  expect(screen.getByText('Batas disalin')).toBeOnTheScreen();
});

it('ANG-7: offers no copy without a limit to copy', async () => {
  const fixtures = await createBudgetApp();
  await startApp(fixtures.data, '/budgets/limit');

  await screen.findByRole('button', { name: 'Simpan batas' });
  expect(screen.queryByRole('button', { name: 'Salin dari bulan lalu' })).toBeNull();
});
