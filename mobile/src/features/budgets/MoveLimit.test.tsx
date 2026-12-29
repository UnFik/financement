import { act, screen, waitFor } from '@testing-library/react-native';
import { nextStart, type BudgetFixtures } from '@/test/budgetFixtures';
import { choose, press, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

const card = (name: RegExp | string) => screen.findByRole('button', { name });
const cover = 'Tutup Rp 180.000 dari Hiburan';
const confirm = 'Pindahkan Rp 180.000';

async function overLimit() {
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

const limits = async (fixtures: BudgetFixtures) =>
  [await fixtures.card('food'), await fixtures.card('entertainment')].map((it) => it?.limit);

async function open(fixtures: BudgetFixtures) {
  await startApp(fixtures.data, '/budgets');
}

it('ANG-10: moves the excess after a confirmation, and the total stays', async () => {
  const fixtures = await overLimit();
  const balance = await fixtures.balanceOf('cash');
  await open(fixtures);

  await press(cover);
  expect(screen.getByText('Rp 180.000, hanya periode Desember 2026')).toBeOnTheScreen();
  expect(screen.getByText('Total batas dan saldo dompet tidak berubah.')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: /^Hiburan/ })).toBeChecked();
  expect(screen.getByText('Rp 2.500.000 jadi Rp 2.680.000')).toBeOnTheScreen();
  expect(screen.getByText('Jadi 100%')).toBeOnTheScreen();
  expect(screen.getByText('Rp 1.000.000 jadi Rp 820.000')).toBeOnTheScreen();
  expect(screen.getByText('Terpakai 51% · Sisa Rp 400.000')).toBeOnTheScreen();
  await press(confirm);

  expect(await card('Makan & Minum, 100%, Sisa Rp 0')).toBeOnTheScreen();
  expect(await card('Hiburan, 51%, Sisa Rp 400.000')).toBeOnTheScreen();
  expect(screen.getByLabelText(/, Rp 6\.500\.000$/)).toBeOnTheScreen();
  expect(screen.getByText('Batas dipindah')).toBeOnTheScreen();
  expect(await fixtures.balanceOf('cash')).toEqual(balance);
});

it('ANG-10: shows the result of another source', async () => {
  const fixtures = await overLimit();
  await open(fixtures);
  await press(cover);

  await choose(/^Transportasi/);
  expect(screen.getByText('Rp 1.200.000 jadi Rp 1.020.000')).toBeOnTheScreen();
  expect(screen.getByText('Terpakai 84% · Sisa Rp 160.000')).toBeOnTheScreen();
  await choose(/^Belanja Harian/);
  expect(screen.getByText('Rp 1.800.000 jadi Rp 1.620.000')).toBeOnTheScreen();
  expect(screen.getByText('Terpakai 96% · Sisa Rp 72.000')).toBeOnTheScreen();
});

it('ANG-10: "Batal", the area above and the back button change no limit', async () => {
  const fixtures = await overLimit();
  await open(fixtures);

  await press(cover);
  await press('Batal');
  await press(cover);
  await press('Tutup');
  await waitFor(() => expect(screen.queryByRole('button', { name: confirm })).toBeNull());

  expect(await limits(fixtures)).toEqual([2_500_000, 1_000_000]);
});

it('ANG-10: two fast taps move one time', async () => {
  const fixtures = await overLimit();
  await open(fixtures);
  await press(cover);
  const { write } = fixtures.data.database;
  let start = () => {};
  const isStarted = new Promise<void>((resolve) => {
    start = resolve;
  });
  jest.spyOn(fixtures.data.database, 'write').mockImplementation(async (work) => {
    await isStarted;
    return write(work);
  });

  await press(confirm);
  await press(confirm);
  await act(async () => start());

  expect(await card('Makan & Minum, 100%, Sisa Rp 0')).toBeOnTheScreen();
  expect(await limits(fixtures)).toEqual([2_680_000, 820_000]);
});

it('ANG-10: shows an error and keeps the limits when the storage fails', async () => {
  const fixtures = await overLimit();
  await open(fixtures);
  await press(cover);
  jest.spyOn(fixtures.data.database, 'write').mockRejectedValueOnce(new Error('disk full'));

  await press(confirm);

  expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
  expect(await limits(fixtures)).toEqual([2_500_000, 1_000_000]);
});

it('ANG-10: tells the user when the offer changed', async () => {
  const fixtures = await overLimit();
  await open(fixtures);
  await press(cover);
  await spend(fixtures, 'food', 10_000);

  await press(confirm);

  expect(
    await screen.findByText(
      'Batas atau pemakaian sudah berubah. Periksa lagi, lalu coba pindahkan.',
    ),
  ).toBeOnTheScreen();
  expect(await card('Tutup Rp 190.000 dari Hiburan')).toBeOnTheScreen();
  expect(await limits(fixtures)).toEqual([2_500_000, 1_000_000]);
});

it('ANG-10: the change of a limit uses the new limit after a move', async () => {
  const fixtures = await overLimit();
  await open(fixtures);
  await press(cover);
  await press(confirm);

  await press(/^Makan & Minum/);
  await press('Ubah batas');

  expect(await card('Batas, Rp 2.680.000')).toBeOnTheScreen();
  expect(screen.getByText('Sudah terpakai 100%')).toBeOnTheScreen();
  expect(screen.getByText('Sisa Rp 0')).toBeOnTheScreen();
});

it('ANG-10: shows no button without a source', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('entertainment', 100_000);
  await spend(fixtures, 'food', 2_680_000);
  await open(fixtures);

  expect(await card(/^Makan & Minum, ! 107%, Lebih Rp 180\.000/)).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Tutup Rp/ })).toBeNull();
  await press(/^Makan & Minum/);
  expect(
    await screen.findByText(
      'Belum ada kategori lain yang sisanya cukup untuk menutup Rp 180.000. Kamu tetap bisa mencatat seperti biasa.',
    ),
  ).toBeOnTheScreen();
});

it('ANG-10: covers the largest excess first, and then the next one', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('shopping', 1_800_000);
  await fixtures.limit('entertainment', 1_000_000);
  await spend(fixtures, 'food', 2_680_000);
  await spend(fixtures, 'shopping', 1_850_000);
  await spend(fixtures, 'entertainment', 420_000);
  await open(fixtures);

  await press(cover);
  await press(confirm);

  expect(await card('Tutup Rp 50.000 dari Hiburan')).toBeOnTheScreen();
});

it('ANG-10: covers the smaller excess when only that one has a source', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('shopping', 1_800_000);
  await fixtures.limit('entertainment', 1_000_000);
  await spend(fixtures, 'food', 2_680_000);
  await spend(fixtures, 'shopping', 1_850_000);
  await spend(fixtures, 'entertainment', 900_000);
  await open(fixtures);

  expect(await card('Tutup Rp 50.000 dari Hiburan')).toBeOnTheScreen();
  expect(await card(/^Makan & Minum, ! 107%, Lebih Rp 180\.000/)).toBeOnTheScreen();
});

it('ANG-10: offers only a source with enough left, down to a limit of zero', async () => {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('house', 180_000);
  await fixtures.limit('transport', 179_999);
  await spend(fixtures, 'food', 2_680_000);
  await open(fixtures);
  await press(/^Tutup Rp 180\.000/);

  expect(screen.getAllByRole('radio')).toHaveLength(1);
  await press(confirm);

  expect(await card(/, 0%, Sisa Rp 0$/)).toBeOnTheScreen();
  expect(await fixtures.card('house')).toMatchObject({ limit: 0, percentage: 0 });
  await spend(fixtures, 'house', 10_000);
  expect(await fixtures.card('house')).toMatchObject({ excess: 10_000, percentage: null });
});

it('ANG-10: moves a second time, and the copy keeps the typed limits', async () => {
  const fixtures = await overLimit();
  await open(fixtures);
  await press(cover);
  await press(confirm);
  await card('Makan & Minum, 100%, Sisa Rp 0');

  await spend(fixtures, 'food', 20_000);
  await fixtures.move('entertainment', 'food', 20_000);
  expect(await limits(fixtures)).toEqual([2_700_000, 800_000]);
  await fixtures.limit('food', 3_000_000);
  fixtures.data.setNow('2027-01-02T09:00:00+07:00');
  await fixtures.copy(nextStart);

  expect(await limits(fixtures)).toEqual([3_000_000, 800_000]);
  expect((await fixtures.card('food', nextStart))?.limit).toBe(3_000_000);
  expect((await fixtures.card('entertainment', nextStart))?.limit).toBe(1_000_000);
});

it('ANG-10: shows one line for each move of the period', async () => {
  const fixtures = await overLimit();
  await open(fixtures);
  expect(screen.queryByText(/hanya periode ini/)).toBeNull();
  await press(cover);
  await press(confirm);
  const first = 'Rp 180.000 dari Hiburan, hanya periode ini.';
  expect(await screen.findByText(first)).toBeOnTheScreen();

  await act(() => spend(fixtures, 'food', 20_000, '2026-12-21', 'snack'));
  await act(async () => {
    await fixtures.move('entertainment', 'food', 20_000);
  });
  await press('Periode berikutnya');
  await press('Periode sebelumnya');

  expect(await screen.findByText('Rp 20.000 dari Hiburan, hanya periode ini.')).toBeOnTheScreen();
  expect(screen.getByText(first)).toBeOnTheScreen();
  expect(await limits(fixtures)).toEqual([2_700_000, 800_000]);
});
