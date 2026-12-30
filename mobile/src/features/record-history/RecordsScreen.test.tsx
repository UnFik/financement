import { fireEvent, within } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { StyleSheet, type ViewStyle } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { archiveCategory } from '@/data/categories/categoryRepository';
import { saveAdjustment } from '@/data/records/adjustment';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import type { EntryInput, IncomeInput, TransferInput } from '@/data/types';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { resetWindow, setWindow } from '@/test/setWindow';
import { topPage } from '@/test/topPage';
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
    expect(await screen.findByText('Belum ada transaksi bulan ini.')).toBeOnTheScreen();
    expect(screen.queryByText(/pertamamu/)).toBeNull();
    expect(screen.queryByText('Buku')).toBeNull();
    await press('Catat transaksi');
    expect(screen).toHavePathname('/records/new');
  });

  it('UMUM-3, decision 98: a new user sees the text about the first record', async () => {
    await show();
    expect(await screen.findByText('Belum ada transaksi')).toBeOnTheScreen();
    expect(screen.getByText('Catat pemasukan atau pengeluaran pertamamu.')).toBeOnTheScreen();
    expect(screen.queryByText('Belum ada transaksi bulan ini.')).toBeNull();
    await press('Catat transaksi');
    expect(screen).toHavePathname('/records/new');
  });

  it('decision 87: the search, the filters and the trash stay on an empty page', async () => {
    await show();
    await screen.findByText('Belum ada transaksi');
    expect(screen.getByLabelText('Cari nama transaksi')).toBeOnTheScreen();
    for (const name of [/^Bulan, /, /^Dompet, /, /^Kategori, /, 'Tempat sampah'])
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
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

const november = parseLocalDate('2026-11-20');
async function choose(filter: string, choice: RegExp) {
  await press(new RegExp(`^${filter}, `));
  await fireEvent.press(await screen.findByRole('radio', { name: choice }));
}
const chip = (name: string) => screen.findByRole('button', { name });
const choicesOf = async (filter: string) => {
  await press(new RegExp(`^${filter}, `));
  await screen.findAllByRole('radio');
  const labels = screen.getAllByRole('radio').map(({ props }) => String(props.accessibilityLabel));
  await press('Tutup');
  return labels.map((label) => label.replaceAll('\u00a0', ' '));
};

describe('the filters of "Transaksi"', () => {
  it('PRD 2.1: shows one month or all months', async () => {
    await save(expense('Buku', 40_000, { date: november }), expense('Kopi', 18_000));
    await show();
    await screen.findByText('Kopi');
    expect(screen.queryByText('Buku')).toBeNull();
    expect(screen.getByText('Desember')).toBeOnTheScreen();
    await choose('Bulan', /^November 2026, Bulan lalu/);
    expect(await screen.findByText('Buku')).toBeOnTheScreen();
    expect(rows()).toEqual(['Buku, Tunai, −Rp 40.000']);
    expect(await chip('Bulan, November')).toBeSelected();
    await choose('Bulan', /^Semua bulan, Sejak catatan pertama/);
    await screen.findByText('2 transaksi');
    expect(rows()).toEqual(['Kopi, Tunai, −Rp 18.000', 'Buku, Tunai, −Rp 40.000']);
    await choose('Bulan', /^Desember 2026, Bulan ini/);
    await screen.findByText('Hari ini');
    expect(await chip('Bulan, Desember')).not.toBeSelected();
    expect(screen.queryByText('1 transaksi')).toBeNull();
  });

  it('PRD 2.1: a filter stays after a return from the detail', async () => {
    await save(expense('Buku', 40_000, { date: november }), expense('Kopi', 18_000));
    await show();
    await choose('Bulan', /^November 2026/);
    await press(/^Buku/);
    expect(screen).toHavePathname('/records/Buku');
    await testRouter.back('/records');
    expect(await chip('Bulan, November')).toBeSelected();
    expect(rows()).toEqual(['Buku, Tunai, −Rp 40.000']);
  });

  it('PRD 2.1: offers three months or more', async () => {
    await save(expense('Kopi', 18_000));
    await show();
    await screen.findByText('Kopi');
    expect(await choicesOf('Bulan')).toEqual([
      'Semua bulan, Sejak catatan pertama',
      'Desember 2026, Bulan ini',
      'November 2026, Bulan lalu',
      'Oktober 2026, 2 bulan lalu',
    ]);
  });

  it('PRD 2.1: offers each month from the first record', async () => {
    const date = parseLocalDate('2025-11-30');
    await fixtures.addWallet('Lama', 0, { openingDate: date });
    await save(expense('Buku', 40_000, { walletId: 'Lama', date }));
    await show();
    const all = await choicesOf('Bulan');
    expect(all).toHaveLength(15);
    expect(all.at(-1)).toBe('November 2025, 13 bulan lalu');
  });

  it('PRD 2.1, AKSES-1: the wallet works together with the search', async () => {
    await save(
      expense('Kopi', 18_000),
      expense('Kopi susu', 22_000, { date: thursday }),
      expense('Kopi digital', 25_000, { walletId: 'Dompet digital' }),
      expense('Parkir', 5_000),
    );
    await show();
    await search('Kopi');
    await choose('Dompet', /^Tunai/);
    expect(await screen.findByLabelText(/^2 transaksi, −Rp.40\.000$/)).toBeOnTheScreen();
    expect(rows()).toEqual(['Kopi, Tunai, −Rp 18.000', 'Kopi susu, Tunai, −Rp 22.000']);
    expect(await chip('Dompet, Tunai')).toBeSelected();
    expect(await chip('Kategori, Semua kategori')).not.toBeSelected();
  });

  it('CAT-3: a transfer is in the list of its two wallets', async () => {
    await save(toDigital());
    await show();
    for (const wallet of ['Rekening Utama', 'Dompet digital']) {
      await choose('Dompet', new RegExp(`^${wallet}`));
      await chip(`Dompet, ${wallet}`);
      expect(await screen.findByText('Isi dompet digital')).toBeOnTheScreen();
    }
    await choose('Dompet', /^Tunai/);
    expect(await screen.findByText('Tidak ada hasil')).toBeOnTheScreen();
  });

  it('PRD 2.1, R-4.1: a category shows only its part of a split', async () => {
    await save(
      expense('Belanja', 100_000, {
        parts: [
          { categoryId: fixtures.category('food'), amount: rupiah(70_000) },
          { categoryId: fixtures.category('shopping'), amount: rupiah(30_000) },
        ],
      }),
      expense('Bensin', 50_000, { categoryId: fixtures.category('transport') }),
    );
    await show();
    await choose('Kategori', /^Belanja Harian, Pengeluaran/);
    expect(await screen.findByLabelText(/^1 transaksi, −Rp.30\.000$/)).toBeOnTheScreen();
    expect(rows()).toEqual(['Belanja, Tunai · 2 kategori, −Rp 30.000']);
  });

  it('PRD 2.1: an archived wallet or category is not a choice, but its records stay', async () => {
    await fixtures.addWallet('Uang harian', 18_000);
    const categoryId = fixtures.category('entertainment');
    await save(expense('Kopi', 18_000, { walletId: 'Uang harian', categoryId }));
    await archiveWallet(context, 'Uang harian');
    await archiveCategory(context, categoryId);
    await show();
    expect(await screen.findByText('Kopi')).toBeOnTheScreen();
    expect(rows()).toEqual(['Kopi, Uang harian, −Rp 18.000']);
    expect((await choicesOf('Dompet')).join()).not.toMatch(/Uang harian/);
    expect((await choicesOf('Kategori')).join()).not.toMatch(/Hiburan/);
  });

  it('PRD 2.1: "Hapus filter" goes back to the current month', async () => {
    await save(expense('Buku', 40_000, { date: november }), expense('Kopi', 18_000));
    await show();
    await search('Buku');
    await choose('Dompet', /^Tunai/);
    await choose('Kategori', /^Makan & Minum/);
    await choose('Bulan', /^November 2026/);
    await screen.findByText('1 transaksi');
    await press('Hapus filter');
    expect(await screen.findByText('Kopi')).toBeOnTheScreen();
    expect(rows()).toEqual(['Kopi, Tunai, −Rp 18.000']);
    await chip('Bulan, Desember');
    await chip('Dompet, Semua dompet');
    await chip('Kategori, Semua kategori');
    expect(screen.getByLabelText('Cari nama transaksi')).toHaveDisplayValue('');
  });

  it('decision 72: tells which wallets of the archive are active again', async () => {
    await fixtures.addWallet('Uang harian', 50_000);
    await renderRouter(pages, {
      initialUrl: '/records?activated=Uang harian',
      wrapper: createWrapper(context),
    });
    expect(await screen.findByText('Uang harian aktif lagi')).toBeOnTheScreen();
    expect(screen.getByText('Saldonya sekarang Rp\u00a050.000.')).toBeOnTheScreen();
    await press('Tutup');
    expect(screen.queryByText('Uang harian aktif lagi')).toBeNull();
  });

  it('PRD 2.1: the wallet choice shows the owed amount of a credit card', async () => {
    await fixtures.addWallet('Kartu', 500_000, { type: 'credit_card' });
    await show();
    expect(await choicesOf('Dompet')).toEqual([
      'Semua dompet, Termasuk transfer antar dompet',
      'Tunai, Rp 1.450.000',
      'Rekening Utama, Rp 24.800.000',
      'Dompet digital, Rp 2.150.000',
      'Kartu, Terutang Rp 500.000',
    ]);
  });
});

describe('the row of filters', () => {
  afterEach(resetWindow);

  const filterScroll = () => {
    const isRow = ({ type, props }: ReturnType<typeof topPage>) =>
      type === 'RCTScrollView' && props.horizontal === true;
    const [row] = topPage().queryAll(isRow);
    return row!;
  };
  const filterRow = () => within(filterScroll());
  const styleOfRow = () =>
    StyleSheet.flatten(filterScroll().props.contentContainerStyle) as ViewStyle;

  it('PRD 2.1: fits in one row with the margin of the page at 360 dp', async () => {
    await setWindow({ width: 360, height: 640, fontScale: 1 });
    await show();
    await press(/^Dompet, /);
    await fireEvent.press(screen.getByRole('radio', { name: /^Rekening Utama/ }));
    await screen.findByRole('button', { name: 'Dompet, Rekening Utama' });
    expect(styleOfRow()).toMatchObject({
      flexDirection: 'row',
      width: '100%',
      paddingHorizontal: 18,
    });
    for (const name of ['Desember', 'Rekening Utama', 'Kategori']) {
      expect(filterRow().getByText(name)).toHaveProp('numberOfLines', 1);
    }
    expect(filterRow().getByRole('button', { name: /^Bulan, / })).toHaveStyle({
      flexShrink: 0,
      paddingHorizontal: 6,
    });
    expect(filterRow().getByRole('button', { name: /^Dompet, / })).toHaveStyle({ flexShrink: 1 });
  });

  it('PRD 2.1: scrolls sideways to keep a long wallet name whole', async () => {
    await fixtures.addWallet('Tabungan Liburan Keluarga Besar', 0, { type: 'bank' });
    await setWindow({ width: 360, height: 640, fontScale: 1 });
    await show();
    await press(/^Dompet, /);
    await fireEvent.press(screen.getByRole('radio', { name: /^Tabungan Liburan/ }));
    await screen.findByRole('button', { name: 'Dompet, Tabungan Liburan Keluarga Besar' });
    expect(styleOfRow().width).toBeUndefined();
  });

  it('AKSES-3: keeps the full names with two active filters at 360 dp', async () => {
    await setWindow({ width: 360, height: 640, fontScale: 1 });
    await show();
    await press(/^Dompet, /);
    await fireEvent.press(screen.getByRole('radio', { name: /^Rekening Utama/ }));
    await press(/^Kategori, /);
    await fireEvent.press(screen.getByRole('radio', { name: /^Makan & Minum/ }));
    await screen.findByRole('button', { name: 'Kategori, Makan & Minum' });
    expect(styleOfRow().width).toBeUndefined();
    expect(filterRow().getByText('Makan & Minum')).toBeOnTheScreen();
  });

  it('AKSES-3: scrolls sideways with 200% text', async () => {
    await setWindow({ width: 360, height: 640, fontScale: 2 });
    await show();
    await screen.findByRole('button', { name: /^Bulan, / });
    expect(filterRow().getAllByRole('button')).toHaveLength(3);
    expect(styleOfRow().width).toBeUndefined();
    expect(filterRow().getByRole('button', { name: /^Bulan, / })).toHaveStyle({ maxWidth: 324 });
  });
});
