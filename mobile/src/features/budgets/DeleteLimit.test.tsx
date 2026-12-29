import { screen } from '@testing-library/react-native';
import { parseLocalDate } from '@/domain/localDate';
import type { BuiltInCategoryKey } from '@/data/types';
import type { BudgetFixtures } from '@/test/budgetFixtures';
import { expectPath, press, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

const limitPage = ({ category }: BudgetFixtures, key: BuiltInCategoryKey) =>
  `/budgets/limit?period=2026-12-01&category=${category(key)}`;

const card = (name: RegExp | string) => screen.findByRole('button', { name });

async function twoBudgets() {
  const fixtures = await createBudgetApp();
  await fixtures.limit('entertainment', 1_000_000);
  await fixtures.limit('house', 500_000);
  await spend(fixtures, 'entertainment', 420_000);
  await spend(fixtures, 'house', 100_000);
  return fixtures;
}

async function deleteFromPage() {
  await press('Hapus batas');
  await screen.findByText('Batas untuk Desember 2026 dihapus. Transaksi dan saldomu tetap ada.');
  await press('Hapus batas');
  await expectPath(/^\/budgets$/);
}

it('ANG-12: deletes a wrong limit after a confirmation, and keeps the records', async () => {
  const fixtures = await twoBudgets();
  const balance = await fixtures.balanceOf('cash');
  await startApp(fixtures.data, limitPage(fixtures, 'entertainment'));

  await deleteFromPage();

  expect(
    await screen.findByLabelText('Sisa keseluruhan, Rp 400.000, Terpakai 20%, Rp 500.000'),
  ).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Hiburan/ })).toBeNull();
  expect(screen.getByText('Batas Hiburan dihapus')).toBeOnTheScreen();
  expect(screen.getByText('Transaksinya tetap ada')).toBeOnTheScreen();
  expect(await fixtures.balanceOf('cash')).toEqual(balance);
  expect(await fixtures.rows('SELECT id FROM records WHERE deleted_at IS NULL')).toHaveLength(2);
});

it('ANG-12: "Batal" keeps the limit', async () => {
  const fixtures = await twoBudgets();
  await startApp(fixtures.data, limitPage(fixtures, 'entertainment'));

  await press('Hapus batas');
  await press('Batal');

  expect((await fixtures.card('entertainment'))?.limit).toBe(1_000_000);
});

it('ANG-12: shows the empty page after the only limit is deleted', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('entertainment', 1_000_000);
  await startApp(fixtures.data, limitPage(fixtures, 'entertainment'));

  await deleteFromPage();

  expect(await screen.findByText('Belum ada batas')).toBeOnTheScreen();
});

it('ANG-12: keeps a moved limit of another category after a deletion', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('entertainment', 1_000_000);
  await spend(fixtures, 'food', 2_680_000);
  expect(await fixtures.move('entertainment', 'food', 180_000)).toBe(true);
  await startApp(fixtures.data, limitPage(fixtures, 'entertainment'));

  await deleteFromPage();

  expect(await card('Makan & Minum, 100%, Sisa Rp 0')).toBeOnTheScreen();
  const offer = await fixtures.offer(parseLocalDate('2027-01-01'));
  expect(offer?.limits.map(({ category, amount }) => [category.builtInKey, amount.amount])).toEqual(
    [['food', 250_000_000]],
  );
});

it('ANG-12: the limit can be added again', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('entertainment', 1_000_000);
  await spend(fixtures, 'entertainment', 850_000);
  await startApp(fixtures.data, limitPage(fixtures, 'entertainment'));
  await deleteFromPage();

  await fixtures.limit('entertainment', 1_000_000);
  await startApp(fixtures.data, '/budgets');

  expect(await card('Hiburan, 85%, Sisa Rp 150.000')).toBeOnTheScreen();
});
