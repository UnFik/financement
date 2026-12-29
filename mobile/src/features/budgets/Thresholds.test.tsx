import { screen } from '@testing-library/react-native';
import { startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

const near = (detail: string, state: string) => `Mencapai 80%, ${detail}, ${state}`;
const reached = (detail: string, state: string) => `Mencapai 100%, ${detail}, ${state}`;
const waiting = 'Menunggu';
const notShown = 'Tidak ditampilkan';

async function page(key: 'food' | 'transport') {
  const fixtures = await createBudgetApp();
  const open = () => startApp(fixtures.data, `/budgets/${fixtures.category(key)}`);
  return { fixtures, open };
}

it('ANG-2: shows that the two thresholds wait', async () => {
  const { fixtures, open } = await page('food');
  await fixtures.limit('food', 1_000_000);
  await open();

  expect(await screen.findByText('Peringatan periode ini')).toBeOnTheScreen();
  expect(screen.getByLabelText(near('Belum tercapai', waiting))).toBeOnTheScreen();
  expect(screen.getByLabelText(reached('Belum tercapai', waiting))).toBeOnTheScreen();
});

it('ANG-3: tells that the same record passed 80%', async () => {
  const { fixtures, open } = await page('food');
  await fixtures.limit('food', 1_000_000);
  await spend(fixtures, 'food', 1_050_000);
  await open();

  expect(
    await screen.findByLabelText(near('Terlewati transaksi yang sama', notShown)),
  ).toBeOnTheScreen();
  expect(screen.getByLabelText(reached('Muncul 21 Des', 'Sudah'))).toBeOnTheScreen();
});

it('ANG-11: tells that the limit moved, and 100% waits', async () => {
  const { fixtures, open } = await page('transport');
  await fixtures.limit('transport', 1_200_000);
  await fixtures.limit('food', 1_000_000);
  await spend(fixtures, 'transport', 860_000, '2026-12-21', 'ride');
  await spend(fixtures, 'food', 1_180_000);
  await fixtures.move('transport', 'food', 180_000);
  await open();

  expect(await screen.findByLabelText(near('Batasnya dipindah', notShown))).toBeOnTheScreen();
  expect(screen.getByLabelText(reached('Belum tercapai', waiting))).toBeOnTheScreen();
});
