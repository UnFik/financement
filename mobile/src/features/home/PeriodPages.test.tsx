import { screen } from '@testing-library/react-native';
import { saveStartDay } from '@/data/budgets/startDay';
import { saveRefund } from '@/data/records/refunds';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { choose, press, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

const date = parseLocalDate;
const text = (value: string) => value.replaceAll('Rp ', 'Rp\u00a0');
const balanceCard = () => screen.findByRole('button', { name: /^Saldo pribadi/ });
const label = async () =>
  String((await balanceCard()).props.accessibilityLabel).replaceAll('\u00a0', ' ');

async function startOn25() {
  const fixtures = await createBudgetApp();
  fixtures.data.setNow('2026-10-10T09:00:00+07:00');
  await saveStartDay(fixtures.data, 25);
  fixtures.data.setNow('2026-12-21T09:00:00+07:00');
  return fixtures;
}

async function threeExpenses() {
  const fixtures = await startOn25();
  await spend(fixtures, 'food', 70_000, date('2026-11-24'));
  await spend(fixtures, 'food', 40_000, date('2026-11-26'));
  await spend(fixtures, 'food', 60_000, date('2026-12-20'));
  return fixtures;
}

it('TGL-5: uses the period from day 25 on Beranda and "Transaksi"', async () => {
  const fixtures = await threeExpenses();
  await startApp(fixtures.data, '/');
  expect(await label()).toContain('Keluar Rp 100.000');

  await press('Hari ini');

  expect(await screen.findByRole('button', { name: /25 Nov – 24 Des/ })).toBeOnTheScreen();
  expect(screen.getByText('food-40000')).toBeOnTheScreen();
  expect(screen.getByText('food-60000')).toBeOnTheScreen();
  expect(screen.queryByText('food-70000')).toBeNull();

  await press(/^Kategori, /);
  await choose(/^Makan & Minum/);

  expect(await screen.findByText('2 transaksi')).toBeOnTheScreen();
  expect(screen.getByText(text('−Rp 100.000'))).toBeOnTheScreen();
});

it('TGL-5: Beranda shows the dates of the period', async () => {
  const fixtures = await threeExpenses();
  await startApp(fixtures.data, '/');

  expect(await label()).toContain('25 Nov – 24 Des, Masuk');
  expect(screen.getByText('25 Nov – 24 Des')).toBeOnTheScreen();
});

it('TGL-5: Beranda shows the dates of a transition period', async () => {
  const fixtures = await createBudgetApp();
  await spend(fixtures, 'food', 60_000);
  await saveStartDay(fixtures.data, 25);
  await startApp(fixtures.data, '/');

  expect(await label()).toContain('1–24 Des, Masuk');
});

it('TGL-5: Beranda shows no dates with the start day 1', async () => {
  const fixtures = await createBudgetApp();
  await spend(fixtures, 'food', 60_000);
  await startApp(fixtures.data, '/');

  expect(await label()).not.toContain('–');
  expect(screen.queryByText(/ – |\d–\d/)).toBeNull();
});

it('TGL-5: lists the periods by their dates in the month filter', async () => {
  const fixtures = await threeExpenses();
  await startApp(fixtures.data, '/records');

  await press('Bulan, 25 Nov – 24 Des');
  await choose(/25 Okt – 24 Nov/);

  expect(await screen.findByText('food-70000')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Bulan, 25 Okt – 24 Nov' })).toBeOnTheScreen();
});

it('TGL-5: keeps the names of the months with the start day 1', async () => {
  const fixtures = await createBudgetApp();
  await spend(fixtures, 'food', 60_000);
  await startApp(fixtures.data, '/records');
  expect(await screen.findByRole('button', { name: /Desember/ })).toBeOnTheScreen();
});

it('TGL-5: shows the name of the month on a wallet with the start day 1', async () => {
  const fixtures = await createBudgetApp();
  await startApp(fixtures.data, '/wallets/cash');
  expect(await screen.findByRole('header', { name: /Desember/ })).toBeOnTheScreen();
});

it('TGL-5: shows the dates of the period and its totals on a wallet', async () => {
  const fixtures = await threeExpenses();
  await startApp(fixtures.data, '/wallets/cash');

  expect(await screen.findByRole('header', { name: /25 Nov – 24 Des/ })).toBeOnTheScreen();
  expect(screen.getByText(text('−Rp 100.000'))).toBeOnTheScreen();
});

it('UMUM-1: starts the totals again on day 25 and keeps the balance', async () => {
  const fixtures = await threeExpenses();
  fixtures.data.setNow('2026-12-25T09:00:00+07:00');
  await startApp(fixtures.data, '/');

  expect(await label()).toBe(
    'Saldo pribadi Rp 9.830.000, 25 Des – 24 Jan, Masuk Rp 0, Keluar Rp 0',
  );
});

it('UMUM-1: shows Rp 0 and the money that came back for only a refund', async () => {
  const fixtures = await createBudgetApp();
  await spend(fixtures, 'food', 300_000, date('2026-12-20'), 'Acara');
  fixtures.data.setNow('2027-01-05T09:00:00+07:00');
  await saveRefund(fixtures.data, {
    id: 'back',
    expenseId: 'Acara',
    categoryId: fixtures.category('food'),
    amount: rupiah(200_000),
    date: date('2027-01-05'),
  });
  await startApp(fixtures.data, '/');

  expect(await label()).toContain('Masuk Rp 0, Keluar Rp 0, Rp 200.000 kembali');
  expect(screen.getByText(text('Rp 200.000 kembali'))).toBeOnTheScreen();
});
