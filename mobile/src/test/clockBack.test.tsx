import { screen } from 'expo-router/testing-library';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { changeRecord, saveRecord } from '@/data/records/recordRepository';
import { completeIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData } from './createTestData';
import { expectPath, press, startApp } from './startApp';

const minute = 60_000;
const steps = [
  { step: '8 minutes', time: 8 * minute },
  { step: '5 hours', time: 300 * minute },
];

function moveClockBack(time: number) {
  const now = Date.now;
  jest.spyOn(Date, 'now').mockImplementation(() => now() - time);
}

async function startWithRecord() {
  const data = await createTestData();
  const fixtures = await createRecordFixtures(data);
  await completeIntroduction(data, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(200_000),
    openingDate: parseLocalDate('2026-12-01'),
  });
  await fixtures.addWallet('bank', 1_000_000, { name: 'Rekening Utama', type: 'bank' });
  await saveRecord(data, fixtures.expense({ walletId: 'cash' }));
  await startApp(data);
  return { data, fixtures };
}

describe('clock of the phone that goes back', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each(steps)('CAT-1: opens a new form with new data after $step', async ({ time }) => {
    const { data, fixtures } = await startWithRecord();
    await press('Catat transaksi');
    expect(await screen.findByRole('button', { name: 'Dompet, Tunai' })).toBeOnTheScreen();
    await press('Tutup');
    moveClockBack(time);
    await saveRecord(data, fixtures.expense({ id: 'next', walletId: 'bank' }));
    await press('Catat transaksi');
    expect(await screen.findByRole('button', { name: 'Dompet, Rekening Utama' })).toBeOnTheScreen();
  });

  it.each(steps)('CAT-5: opens a saved record with new data after $step', async ({ time }) => {
    const { data, fixtures } = await startWithRecord();
    await press(/^Kopi/);
    await expectPath(/^\/records$/);
    await press(/^Kopi/);
    await press('Ubah transaksi');
    expect(await screen.findByLabelText('Nama')).toHaveDisplayValue('Kopi');
    await press('Kembali');
    moveClockBack(time);
    await changeRecord(data, fixtures.expense({ walletId: 'cash', name: 'Teh' }));
    await press('Ubah transaksi');
    expect(await screen.findByLabelText('Nama')).toHaveDisplayValue('Teh');
  });
});
