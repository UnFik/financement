import { screen } from '@testing-library/react-native';
import { getStartDay, saveStartDay } from '@/data/budgets/startDay';
import { choose, expectPath, press, startApp } from '@/test/startApp';
import { createBudgetApp } from '@/test/startBudgets';

const field = (day: number) => `Tanggal awal · bawaan 1, ${day}`;

async function select(from: number, day: number) {
  await press(field(from));
  await choose(String(day));
}

async function open(path = '/start-day') {
  const fixtures = await createBudgetApp();
  await startApp(fixtures.data, path);
  return fixtures;
}

const expectNoTransition = () => expect(screen.queryByText('Periode peralihan')).toBeNull();

it('TGL-5: opens from "Pengaturan" in place of the simple page', async () => {
  await open('/settings');

  await press('Awal bulan, Tanggal 1');
  await expectPath(/^\/start-day$/);

  expect(await screen.findByRole('button', { name: field(1) })).toBeOnTheScreen();
  expect(screen.queryByText('Bagian ini dibuat di tahap berikutnya')).toBeNull();
  expectNoTransition();
});

it('TGL-5: opens from the calendar of "Anggaran"', async () => {
  await open('/budgets');

  await press('Awal bulan');

  await expectPath(/^\/start-day$/);
});

it('R-2.3: shows the transition period from day 1 to day 25 before the save', async () => {
  const { data } = await open();

  await select(1, 25);

  expect(screen.getByText('1–24 Des 2026')).toBeOnTheScreen();
  expect(screen.getByLabelText('Peralihan, 1–24 Des, 24 hari')).toBeOnTheScreen();
  expect(screen.getByLabelText('Berikutnya, 25 Des – 24 Jan, 31 hari')).toBeOnTheScreen();
  expect(screen.getByText('Periode yang lalu tetap sama.')).toBeOnTheScreen();
  expect(await getStartDay(data)).toBe(1);
});

it('R-2.3: changes nothing when the user goes back without a save', async () => {
  const fixtures = await open('/settings');

  await press('Awal bulan, Tanggal 1');
  await select(1, 25);
  await press('Kembali');

  await expectPath(/^\/settings$/);
  expect(await getStartDay(fixtures.data)).toBe(1);
  expect((await fixtures.read()).period).toEqual({ start: '2026-12-01', end: '2026-12-31' });
});

it('TGL-5: saves day 25, and "Pengaturan" shows it', async () => {
  const { data } = await open('/settings');

  await press('Awal bulan, Tanggal 1');
  await select(1, 25);
  await press('Simpan');

  await expectPath(/^\/settings$/);
  expect(await screen.findByRole('button', { name: 'Awal bulan, Tanggal 25' })).toBeOnTheScreen();
  expect(await getStartDay(data)).toBe(25);
});

it('R-2.3: shows no transition period for the same day, and keeps the periods', async () => {
  const fixtures = await createBudgetApp();
  await saveStartDay(fixtures.data, 25);
  const before = (await fixtures.read()).period;
  await startApp(fixtures.data, '/settings');

  await press('Awal bulan, Tanggal 25');
  await select(25, 25);
  expectNoTransition();
  await press('Simpan');

  await expectPath(/^\/settings$/);
  expect((await fixtures.read()).period).toEqual(before);
});

it('R-2.3: shows the transition period from day 25 back to day 1', async () => {
  const fixtures = await createBudgetApp();
  fixtures.data.setNow('2026-10-10T09:00:00+07:00');
  await saveStartDay(fixtures.data, 25);
  fixtures.data.setNow('2026-12-21T09:00:00+07:00');
  await startApp(fixtures.data, '/start-day');

  await select(25, 1);

  expect(screen.getByLabelText('Peralihan, 25–30 Nov, 6 hari')).toBeOnTheScreen();
  expect(screen.getByLabelText('Berikutnya, 1–31 Des, 31 hari')).toBeOnTheScreen();
});
