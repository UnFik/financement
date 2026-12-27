import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { PageStack } from '@/components/PageStack';
import { saveAdjustment } from '@/data/records/adjustment';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import type { EntryInput, IncomeInput, TransferInput } from '@/data/types';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { RecordsScreen } from './RecordsScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
  const openingDate = parseLocalDate('2026-10-01');
  await fixtures.addWallet('Tunai', 1_450_000, { openingDate });
  await fixtures.addWallet('Rekening Utama', 24_800_000, { type: 'bank', openingDate });
  await fixtures.addWallet('Dompet digital', 2_150_000, { type: 'digital', openingDate });
});

const pages = {
  _layout: PageStack,
  'records/index': RecordsScreen,
  'records/new': () => null,
  'records/[id]/index': () => null,
  trash: () => null,
};
const show = () => renderRouter(pages, { initialUrl: '/records', wrapper: createWrapper(context) });
const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));

const thursday = parseLocalDate('2026-12-17');
async function save(...entries: EntryInput[]) {
  for (const [index, entry] of entries.entries()) {
    context.setNow(`2026-12-21T09:00:0${index}+07:00`);
    await saveRecord(context, entry);
  }
}
const expense = (name: string, whole: number, values: Partial<EntryInput> = {}) =>
  fixtures.expense({ id: name, name, amount: rupiah(whole), walletId: 'Tunai', ...values });
const income = (name: string, whole: number, values: Partial<IncomeInput> = {}) =>
  fixtures.income({
    id: name,
    name,
    amount: rupiah(whole),
    walletId: 'Rekening Utama',
    ...values,
  });
const toDigital = (values: Partial<TransferInput> = {}) =>
  fixtures.transfer({
    name: 'Isi dompet digital',
    amount: rupiah(500_000),
    date: thursday,
    walletId: 'Rekening Utama',
    destinationWalletId: 'Dompet digital',
    ...values,
  });

const labelsOf = (role: 'header' | 'button') =>
  screen
    .getAllByRole(role)
    .map(({ props }) => String(props.accessibilityLabel).replaceAll('\u00a0', ' '));
const days = () => labelsOf('header').slice(1);
const rows = () => labelsOf('button').filter((label) => /Rp/.test(label));

describe('the list of "Transaksi"', () => {
  it('PRD 2.1, CAT-3, CAT-4: groups the rows by day, with the expenses of the day', async () => {
    await save(
      expense('Bensin', 50_000, { date: thursday }),
      toDigital({ fee: rupiah(2_500) }),
      expense('Makan siang', 32_000),
      expense('Kopi', 18_000),
      income('Gaji', 5_000_000),
    );
    await show();
    await screen.findByText('Hari ini');
    expect(days()).toEqual(['Hari ini, −Rp 50.000', 'Kam, 17 Des, −Rp 52.500']);
    expect(rows()).toEqual([
      'Gaji, Rekening Utama, +Rp 5.000.000',
      'Kopi, Tunai, −Rp 18.000',
      'Makan siang, Tunai, −Rp 32.000',
      'Isi dompet digital, Rekening Utama ke Dompet digital, Rp 500.000',
      'Biaya transfer, Rekening Utama, −Rp 2.500',
      'Bensin, Tunai, −Rp 50.000',
    ]);
  });

  it('PRD 2.1, 4.4: a split and an adjustment have their own rows', async () => {
    await save(
      expense('Belanja', 100_000, {
        parts: [
          { categoryId: fixtures.category('food'), amount: rupiah(70_000) },
          { categoryId: fixtures.category('shopping'), amount: rupiah(30_000) },
        ],
      }),
    );
    await saveAdjustment(context, {
      id: 'adjustment',
      walletId: 'Tunai',
      shownRealBalance: rupiah(1_340_000),
    });
    await show();
    await screen.findByText('Hari ini');
    expect(days()).toEqual(['Hari ini, −Rp 100.000']);
    expect(rows()).toEqual(
      expect.arrayContaining([
        'Belanja, Tunai · 2 kategori, −Rp 100.000',
        'Penyesuaian saldo, Tunai, −Rp 10.000',
      ]),
    );
  });

  it('PRD 2.1: a day with only an income has no total', async () => {
    await save(income('Bonus', 500_000, { date: parseLocalDate('2026-12-20') }));
    await show();
    await screen.findByText('Min, 20 Des');
    expect(days()).toEqual(['Min, 20 Des']);
    expect(rows()).toEqual(['Bonus, Rekening Utama, +Rp 500.000']);
  });

  it('PRD 2.1: a tap on a row opens the record, and the bin opens the trash', async () => {
    await save(expense('Kopi', 18_000));
    await show();
    await press(/^Kopi/);
    expect(screen).toHavePathname('/records/Kopi');
    await testRouter.back('/records');
    await press('Tempat sampah');
    expect(screen).toHavePathname('/trash');
  });

  it('UMUM-3: an empty month gives one next step', async () => {
    await save(expense('Buku', 40_000, { date: parseLocalDate('2026-11-30') }));
    await show();
    expect(await screen.findByText('Belum ada transaksi')).toBeOnTheScreen();
    expect(screen.getByText('Catat pemasukan atau pengeluaran pertamamu.')).toBeOnTheScreen();
    expect(screen.queryByText('Buku')).toBeNull();
    await press('Catat transaksi');
    expect(screen).toHavePathname('/records/new');
  });
});

const search = async (text: string) =>
  fireEvent.changeText(await screen.findByLabelText('Cari nama transaksi'), text);

describe('the search of "Transaksi"', () => {
  it('PRD 2.1: finds the names with no difference of capital letters', async () => {
    await save(
      expense('Parkir', 5_000),
      expense('Kopi', 18_000),
      expense('Kopi susu', 22_000, { date: parseLocalDate('2026-12-19') }),
    );
    await show();
    await search('kopi');
    await screen.findByText('2 transaksi');
    expect(days()).toEqual([
      '2 transaksi, −Rp 40.000',
      'Hari ini, −Rp 18.000',
      'Sab, 19 Des, −Rp 22.000',
    ]);
    expect(rows()).toEqual(['Kopi, Tunai, −Rp 18.000', 'Kopi susu, Tunai, −Rp 22.000']);
  });

  it('PRD 2.1: a transfer and its fee are one transaction', async () => {
    await save(toDigital({ name: 'Biaya transfer sekolah', fee: rupiah(2_500) }));
    await show();
    await search('biaya');
    expect(await screen.findByText('1 transaksi')).toBeOnTheScreen();
    expect(rows()).toHaveLength(2);
  });

  it('PRD 2.1: stays after a return from the detail', async () => {
    await save(expense('Parkir', 5_000), expense('Kopi', 18_000));
    await show();
    await search('Kopi');
    await screen.findByText('1 transaksi');
    await press(/^Kopi/);
    expect(screen).toHavePathname('/records/Kopi');
    await testRouter.back('/records');
    expect(await screen.findByDisplayValue('Kopi')).toBeOnTheScreen();
    expect(rows()).toEqual(['Kopi, Tunai, −Rp 18.000']);
  });

  it('UMUM-3: a search without a result can go back to all records', async () => {
    await save(expense('Kopi', 18_000));
    await show();
    await search('Parkir');
    expect(await screen.findByText('Tidak ada hasil')).toBeOnTheScreen();
    expect(screen.getByText('Coba tanpa penyaring.')).toBeOnTheScreen();
    await press('Hapus filter');
    expect(await screen.findByText('Kopi')).toBeOnTheScreen();
    expect(screen.getByLabelText('Cari nama transaksi')).toHaveDisplayValue('');
  });
});
