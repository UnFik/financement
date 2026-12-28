import { screen, testRouter } from 'expo-router/testing-library';
import { completeIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from './createTestData';
import { choose, enterText, expectPath, press, pressKeys, startApp } from './startApp';

let data: TestData;

beforeEach(async () => {
  data = await createTestData();
  data.setNow('2027-01-02T12:00:00+07:00');
  await completeIntroduction(data, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(100_000),
    openingDate: parseLocalDate('2027-01-01'),
  });
});

it('TGL-1, decision 97: the form, the question and the list show the year of 2026', async () => {
  await startApp(data);
  await press('Catat transaksi');
  await pressKeys('5', '000');
  await enterText('Nama', 'Kopi');
  await press('Kategori, Pilih kategori');
  await choose(/^Makan & Minum/);
  await press('Pribadi · Hari ini');
  await press('Bulan sebelumnya');
  await press('Kamis, 31 Des 2026');
  await press('Pakai 31 Desember 2026');
  await screen.findByRole('button', { name: 'Pribadi · Kam, 31 Des 2026' });

  await press('Simpan');
  await press('Majukan saldo awal ke 31 Des 2026');
  await expectPath(/\/saved$/);
  await testRouter.push('/records');
  await press('Bulan, Januari');
  await choose(/^Desember 2026/);
  expect(await screen.findByText('Kam, 31 Des 2026')).toBeOnTheScreen();
  expect(screen.getByText('Kopi')).toBeOnTheScreen();
});
