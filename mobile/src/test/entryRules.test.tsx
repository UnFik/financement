import { screen, testRouter } from 'expo-router/testing-library';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { hasRecords } from '@/data/records/recordTotals';
import { completeIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from './createTestData';
import { choose, enterText, press, startApp } from './startApp';

let data: TestData;
let fixtures: RecordFixtures;

beforeEach(async () => {
  data = await createTestData();
  fixtures = await createRecordFixtures(data);
  await completeIntroduction(data, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(100_000),
    openingDate: parseLocalDate('2026-12-01'),
  });
  await fixtures.addWallet('Rekening', 200_000);
});

it('CAT-2: the category, the wallet and the date stay after a refused amount of Rp 0', async () => {
  await startApp(data);
  await press('Catat transaksi');
  await enterText('Nama', 'Kopi');
  await press('Kategori, Pilih kategori');
  await choose(/^Makan & Minum/);
  await press('Dompet, Tunai');
  await choose(/^Rekening/);
  await press('Pribadi · Hari ini');
  await press('Sabtu, 19 Des 2026');
  await press('Pakai 19 Desember');
  await press('Simpan');
  expect(await screen.findByText('Isi nominal di atas nol')).toBeOnTheScreen();
  for (const name of ['Kategori, Makan & Minum', 'Dompet, Rekening', 'Pribadi · Sab, 19 Des'])
    expect(screen.getByRole('button', { name })).toBeOnTheScreen();
  expect(screen.getByLabelText('Nama')).toHaveDisplayValue('Kopi');
  expect(await hasRecords(data)).toBe(false);
});

describe('TGL-1: the day after the current day is not a possible date', () => {
  const tomorrow = () => screen.findByRole('button', { name: 'Selasa, 22 Des 2026' });

  it.each(['Pengeluaran', 'Pemasukan', 'Transfer'])('%s', async (type) => {
    await startApp(data);
    await press('Catat transaksi');
    await press('Pengeluaran');
    await choose(type);
    await press('Pribadi · Hari ini');
    expect(await tomorrow()).toBeDisabled();
  });

  it('Ubah transaksi', async () => {
    await saveRecord(data, fixtures.expense({ walletId: 'cash' }));
    await startApp(data);
    await testRouter.push('/records/coffee/edit');
    await press(/^Tanggal, /);
    expect(await tomorrow()).toBeDisabled();
  });
});
