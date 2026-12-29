import { screen } from '@testing-library/react-native';
import { startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';
import { periodParam } from './periodParam';

async function fixturesWithLimit() {
  const fixtures = await createBudgetApp();
  await fixtures.limit('entertainment', 1_000_000);
  await spend(fixtures, 'entertainment', 420_000);
  return fixtures;
}

it.each(['abc', '2026-13-01', '2026-02-30', ''])('reads "%s" as no period', (value) => {
  expect(periodParam(value)).toBeUndefined();
});

it('shows the current period for a broken period on the budgets page', async () => {
  const fixtures = await fixturesWithLimit();

  await startApp(fixtures.data, '/budgets?period=abc');

  expect(await screen.findByRole('button', { name: /^Hiburan, 42%/ })).toBeOnTheScreen();
  expect(screen.getByText('Desember 2026')).toBeOnTheScreen();
});

it('opens the current period for a broken period on the limit page', async () => {
  const fixtures = await fixturesWithLimit();

  await startApp(fixtures.data, '/budgets/limit?period=abc');

  expect(await screen.findByText(/Desember 2026/)).toBeOnTheScreen();
});

it('shows the current period for a broken period on the category page', async () => {
  const fixtures = await fixturesWithLimit();

  await startApp(fixtures.data, `/budgets/${fixtures.category('entertainment')}?period=2026-13-01`);

  expect(await screen.findByLabelText(/^Hiburan, Terpakai 42%/)).toBeOnTheScreen();
});
