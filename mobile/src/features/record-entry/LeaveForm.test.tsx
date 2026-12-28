import { screen, testRouter } from 'expo-router/testing-library';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { hasRecords } from '@/data/records/recordTotals';
import { completeIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { choose, enterText, expectPath, press, pressKeys, startApp } from '@/test/startApp';

const question = 'Buang isian ini?';
let data: TestData;
let fixtures: RecordFixtures;

beforeEach(async () => {
  data = await createTestData();
  fixtures = await createRecordFixtures(data);
  await completeIntroduction(data, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(200_000),
    openingDate: parseLocalDate('2026-12-01'),
  });
  await fixtures.addWallet('bank', 100_000);
});

const goBack = () => testRouter.back();
const ways: [string, () => Promise<unknown>][] = [
  ['the close button', () => press('Tutup')],
  ['the back button of the phone', goBack],
];

async function openForm() {
  await startApp(data);
  await press('Catat transaksi');
  await screen.findByRole('button', { name: 'Tutup' });
}

async function expectClosed(path: RegExp) {
  await expectPath(path);
  expect(screen.queryByText(question)).toBeNull();
}

describe('decision 94: the entry form', () => {
  it.each(ways)('AKSES-6: %s asks, and the user continues or discards', async (_name, close) => {
    await openForm();
    await pressKeys('1', '8', '000');
    await enterText('Nama', 'Kopi');
    await close();
    expect(await screen.findByText(question)).toBeOnTheScreen();
    expect(screen.getByText('Catatan ini belum disimpan.')).toBeOnTheScreen();
    await press('Lanjut mengisi');
    await expectClosed(/^\/records\/new$/);
    expect(screen.getByLabelText('Nominal, Rp\u00a018.000')).toBeOnTheScreen();
    expect(screen.getByLabelText('Nama')).toHaveDisplayValue('Kopi');

    await close();
    await press('Buang');
    await expectClosed(/^\/$/);
    expect(await hasRecords(data)).toBe(false);
    expect(await fixtures.balanceOf('cash')).toEqual(rupiah(200_000));
  });

  it.each(ways)('closes an empty form with %s and asks nothing', async (_name, close) => {
    await openForm();
    await press('Pengeluaran');
    await choose('Pemasukan');
    await close();
    await expectClosed(/^\/$/);
  });

  it('does not ask for a different page or for a save', async () => {
    await openForm();
    await pressKeys('5', '000');
    await press('Favorit');
    await expectClosed(/^\/favorites\/expense$/);
    await goBack();
    await expectClosed(/^\/records\/new$/);
    await enterText('Nama', 'Parkir');
    await press('Kategori, Pilih kategori');
    await choose(/^Transportasi/);
    await press('Simpan');
    await expectClosed(/\/saved$/);
    await press('Selesai');
    await expectClosed(/^\/$/);
  });

  it('asks after a refused save', async () => {
    await openForm();
    await press('Simpan');
    await enterText('Nama', 'Kopi');
    await goBack();
    await press('Buang');
    await expectClosed(/^\/$/);
  });

  it('does not ask for the start values of "Pindah saldo"', async () => {
    await startApp(data);
    await testRouter.push('/records/new?moveBalanceOf=cash');
    expect(await screen.findByLabelText('Nominal, Rp\u00a0200.000')).toBeOnTheScreen();
    await goBack();
    await expectClosed(/^\/$/);
  });
});

describe('decision 94: "Ubah transaksi"', () => {
  beforeEach(async () => {
    await saveRecord(data, fixtures.expense());
    await startApp(data);
    await testRouter.push('/records/coffee');
    await press('Ubah transaksi');
    await screen.findByRole('button', { name: 'Simpan perubahan' });
  });

  it('CAT-5: asks for a change and keeps the record after "Buang"', async () => {
    await enterText('Nama', 'Teh');
    await goBack();
    expect(await screen.findByText(question)).toBeOnTheScreen();
    await press('Lanjut mengisi');
    expect(screen.getByLabelText('Nama')).toHaveDisplayValue('Teh');
    await press('Kembali');
    await press('Buang');
    await expectClosed(/^\/records\/coffee$/);
    expect(await getRecord(data, 'coffee')).toMatchObject({ name: 'Kopi' });
  });

  it('asks nothing without a change, after an undone change and after a save', async () => {
    await enterText('Nama', 'Teh');
    await enterText('Nama', 'Kopi');
    await press('Kembali');
    await expectClosed(/^\/records\/coffee$/);
    await press('Ubah transaksi');
    await enterText('Nama', 'Teh');
    await press('Simpan perubahan');
    await expectClosed(/^\/records\/coffee$/);
  });
});
