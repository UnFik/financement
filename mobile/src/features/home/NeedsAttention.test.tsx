import { screen } from '@testing-library/react-native';
import { expectPath, press, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

const food = 'Makan & Minum, Lebih Rp 180.000, ! 107% terpakai';
const shopping = 'Belanja Harian, Sisa Rp 252.000, 86% terpakai';
const heading = (total: number) => `Perlu ditindak, ${total}`;

async function fourBudgets() {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('entertainment', 1_000_000);
  await fixtures.limit('transport', 1_200_000);
  await fixtures.limit('shopping', 1_800_000);
  await spend(fixtures, 'food', 2_680_000);
  await spend(fixtures, 'entertainment', 420_000);
  await spend(fixtures, 'transport', 860_000);
  await spend(fixtures, 'shopping', 1_548_000);
  return fixtures;
}

const rows = () =>
  screen
    .getAllByRole('button')
    .map(({ props }) => String(props.accessibilityLabel).replaceAll('\u00a0', ' '))
    .filter((label) => label.includes('terpakai'));

it('ANG-11: lists the budgets at 80% or more, the highest first', async () => {
  const fixtures = await fourBudgets();
  await startApp(fixtures.data, '/');

  expect(await screen.findByRole('button', { name: heading(2) })).toBeOnTheScreen();
  expect(rows()).toEqual([food, shopping]);
  expect(screen.queryByText(/Akan datang|Minggu ini|Jatuh tempo/)).toBeNull();
});

it('ANG-11: shows the three budgets after the move from "Transportasi"', async () => {
  const fixtures = await fourBudgets();
  await fixtures.move('transport', 'food', 180_000);
  await startApp(fixtures.data, '/');

  expect(await screen.findByRole('button', { name: heading(3) })).toBeOnTheScreen();
  expect(rows()).toEqual([
    'Makan & Minum, Sisa Rp 0, 100% terpakai',
    shopping,
    'Transportasi, Sisa Rp 160.000, 84% terpakai',
  ]);
});

it('UMUM-1: opens the page of an exceeded category, and "Anggaran" for a near one', async () => {
  const fixtures = await fourBudgets();
  await startApp(fixtures.data, '/');

  await press(food);
  await expectPath(new RegExp(`^/budgets/${fixtures.category('food')}`));
  await press('Kembali');
  await press(shopping);
  await expectPath(/^\/budgets$/);
});

it('UMUM-3: has no section below 80% and without a limit', async () => {
  const fixtures = await createBudgetApp();
  await spend(fixtures, 'food', 50_000);
  await startApp(fixtures.data, '/');
  expect(await screen.findByText('Hari ini')).toBeOnTheScreen();
  expect(screen.queryByText('Perlu ditindak')).toBeNull();
});

it('UMUM-3: has no section when each limit is used for less than 80%', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 1_000_000);
  await spend(fixtures, 'food', 790_000);
  await startApp(fixtures.data, '/');

  expect(await screen.findByText('Hari ini')).toBeOnTheScreen();
  expect(screen.queryByText('Perlu ditindak')).toBeNull();
});
