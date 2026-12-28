import { screen, testRouter } from 'expo-router/testing-library';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { deleteRecord } from '@/data/records/trash';
import { completeIntroduction } from '@/data/settings/introduction';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from './createTestData';
import { createSlowDriver } from './slowDriver';
import { choose, enterText, expectPath, press, pressKeys, startApp } from './startApp';

let data: TestData;
let fixtures: RecordFixtures;
let setDelay: (milliseconds: number) => void;

beforeEach(async () => {
  const slow = createSlowDriver();
  setDelay = slow.setDelay;
  data = await createTestData(undefined, slow.driver);
  fixtures = await createRecordFixtures(data);
  await completeIntroduction(data, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(200_000),
    openingDate: parseLocalDate('2026-12-01'),
  });
  await fixtures.addWallet('empty', 0);
  await saveRecord(data, fixtures.expense());
});

async function open(...paths: string[]) {
  for (const path of paths) await testRouter.push(path);
}

const actions: Record<
  string,
  [path: RegExp, act: () => Promise<void>, prepare?: () => Promise<unknown>]
> = {
  'a new record': [
    /^\/records\/[^/]+\/saved$/,
    async () => {
      await press('Catat transaksi');
      await pressKeys('5', '000');
      await enterText('Nama', 'Parkir');
      await press('Kategori, Pilih kategori');
      await choose(/^Transportasi/);
      await press('Simpan');
    },
  ],
  'the change of a record': [
    /^\/records\/coffee$/,
    async () => {
      await open('/records/coffee', '/records/coffee/edit');
      await enterText('Nama', 'Teh');
      await press('Simpan perubahan');
    },
  ],
  'the deletion of a record': [
    /^\/trash$/,
    async () => {
      await open('/records', '/records/coffee');
      await press('Hapus transaksi');
      await press('Hapus');
    },
  ],
  'the restore of a record': [
    /^\/records$/,
    async () => {
      await open('/records', '/trash');
      await press('Pulihkan Kopi');
    },
    () => deleteRecord(data, 'coffee'),
  ],
  'a new wallet': [
    /^\/wallets\/[^/]+\/balance$/,
    async () => {
      await open('/wallets', '/wallets/new');
      await enterText('Nama dompet', 'Dana');
      await press('Simpan');
    },
  ],
  'the change of a wallet': [
    /^\/wallets\/cash$/,
    async () => {
      await open('/wallets', '/wallets/cash', '/wallets/cash/edit');
      await enterText('Nama dompet', 'Uang harian');
      await press('Simpan');
    },
  ],
  'an adjustment': [
    /^\/wallets\/cash$/,
    async () => {
      await open('/wallets', '/wallets/cash', '/wallets/cash/adjust');
      await press(/^Saldo sebenarnya/);
      await pressKeys('Hapus angka', 'Simpan');
      await press('Simpan penyesuaian');
    },
  ],
  'the archive of a wallet': [
    /^\/wallets$/,
    async () => {
      await open('/wallets', '/wallets/empty', '/wallets/empty/edit');
      await press('Arsipkan dompet');
      await press('Arsipkan');
    },
  ],
  'the activation of a wallet': [
    /^\/wallets$/,
    async () => {
      await open('/wallets', '/wallets/archived');
      await press('Aktifkan empty lagi');
    },
    () => archiveWallet(data, 'empty'),
  ],
  'a new category': [
    /^\/categories$/,
    async () => {
      await open('/categories', '/categories/new');
      await enterText('Nama', 'Olahraga');
      await press('Simpan');
    },
  ],
  'the change of a category': [
    /^\/categories$/,
    async () => {
      await open('/categories', `/categories/${fixtures.category('food')}`);
      await enterText('Nama', 'Jajan');
      await press('Simpan');
    },
  ],
  'the archive of a category': [
    /^\/categories$/,
    async () => {
      await open('/categories', `/categories/${fixtures.category('food')}`);
      await press('Arsipkan kategori');
      await press('Arsipkan');
    },
  ],
};

it.each(Object.entries(actions))(
  'PRD 2.1: %s opens its next page when the database is slow',
  async (_, [path, act, prepare]) => {
    await prepare?.();
    await startApp(data);
    await screen.findByRole('button', { name: /^Saldo pribadi/ });
    setDelay(5);
    await act();
    await expectPath(path);
  },
);
