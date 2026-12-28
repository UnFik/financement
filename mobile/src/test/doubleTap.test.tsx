import { act, fireEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { screen, testRouter } from 'expo-router/testing-library';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { completeIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData } from './createTestData';
import { expectPath, startApp } from './startApp';

const entrances: [page: string, button: string | RegExp, next: RegExp][] = [
  ['/', 'Catat transaksi', /^\/records\/new$/],
  ['/', /^Saldo pribadi/, /^\/wallets$/],
  ['/', 'Pengaturan', /^\/settings$/],
  ['/records', /^Kopi/, /^\/records\/coffee$/],
  ['/records', 'Tempat sampah', /^\/trash$/],
  ['/records/coffee', 'Ubah transaksi', /^\/records\/coffee\/edit$/],
  ['/wallets', /^Tunai/, /^\/wallets\/cash$/],
  ['/wallets', 'Tambah dompet', /^\/wallets\/new$/],
  ['/wallets/cash', /Lihat hitungan$/, /^\/wallets\/cash\/balance$/],
  ['/wallets/cash', 'Sesuaikan saldo', /^\/wallets\/cash\/adjust$/],
  ['/categories', 'Tambah kategori', /^\/categories\/new$/],
  ['/records/new', 'Favorit', /^\/favorites\/expense$/],
];

it.each(entrances)('UMUM-7: two fast taps on %s "%s" open one page', async (page, name, next) => {
  const data = await createTestData();
  await completeIntroduction(data, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(200_000),
    openingDate: parseLocalDate('2026-12-01'),
  });
  const fixtures = await createRecordFixtures(data);
  await saveRecord(data, fixtures.expense());
  await startApp(data);
  if (page !== '/') await testRouter.push(page);
  const button = await screen.findByRole('button', { name });
  await fireEvent.press(button);
  await fireEvent.press(button);
  await expectPath(next);
  await act(async () => router.back());
  await expectPath(new RegExp(`^${page}$`));
});
