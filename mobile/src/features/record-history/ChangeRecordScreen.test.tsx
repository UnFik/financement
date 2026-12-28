import { fireEvent, waitFor } from '@testing-library/react-native';
import { useRouter } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { archiveCategory } from '@/data/categories/categoryRepository';
import { saveAdjustment } from '@/data/records/adjustment';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { getPeriodTotals } from '@/data/records/recordTotals';
import type { EntryInput, TransferInput } from '@/data/types';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import { useCreateWallet } from '@/hooks/queries/useWallets';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { ChangeRecordScreen } from './ChangeRecordScreen';
import { RecordDetailScreen } from './RecordDetailScreen';
import { RecordsScreen } from './RecordsScreen';

let context: TestData;
let fixtures: RecordFixtures;
beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('Tunai', 100_000);
});

const NewWalletPage = () => {
  const router = useRouter();
  const { mutate } = useCreateWallet();
  const save = () =>
    mutate(
      {
        id: 'Dompet kerja',
        name: 'Dompet kerja',
        type: 'digital',
        shownOpeningBalance: rupiah(50_000),
        openingDate: parseLocalDate('2026-12-01'),
      },
      { onSuccess: () => router.back() },
    );
  return <Text onPress={save}>Simpan dompet</Text>;
};

const pages = {
  _layout: PageStack,
  'records/index': RecordsScreen,
  'records/[id]/index': RecordDetailScreen,
  'records/[id]/edit': ChangeRecordScreen,
  'wallets/new': NewWalletPage,
};
const december = periodOf(parseLocalDate('2026-12-21'), 1);
const text = (value: string) => value.replaceAll('Rp ', 'Rp\u00a0');
const button = (name: string | RegExp) =>
  screen.findByRole('button', { name: typeof name === 'string' ? text(name) : name });
const press = async (name: string | RegExp) => fireEvent.press(await button(name));
const pressLast = async (name: string) =>
  fireEvent.press((await screen.findAllByRole('button', { name })).at(-1)!);
const choose = async (name: RegExp) =>
  fireEvent.press((await screen.findAllByRole('radio', { name })).at(-1)!);
const typeName = (name: string) => fireEvent.changeText(screen.getByLabelText('Nama'), name);
const saveChange = () => press('Simpan perubahan');
const expectDetail = async (amount: string, id = 'coffee') => {
  expect(await screen.findByText(text(amount))).toBeOnTheScreen();
  expect(screen).toHavePathname(`/records/${id}`);
};
const coffee = (values: Partial<EntryInput> = {}) =>
  fixtures.expense({ walletId: 'Tunai', ...values });
const lunch = () =>
  fixtures.expense({ id: 'lunch', name: 'Makan siang', amount: rupiah(32_000), walletId: 'bank' });

async function goBackFromSheet() {
  const [modal] = screen.container.queryAll(
    ({ props }) => 'onRequestClose' in props && props.visible !== false,
  );
  await fireEvent(modal!, 'requestClose');
}

async function enterAmount(...keys: string[]) {
  await press(/^Nominal, /);
  for (let digit = 0; digit < 6; digit += 1) await press('Hapus angka');
  for (const key of keys) await press(key);
  await press('Simpan');
}

async function openChange(row: RegExp, ...entries: EntryInput[]) {
  for (const entry of entries) await saveRecord(context, entry);
  await renderRouter(pages, { initialUrl: '/records', wrapper: createWrapper(context) });
  await press(row);
  await press('Ubah transaksi');
  await button('Simpan perubahan');
}

describe('the change of an expense or an income', () => {
  it('CAT-5: a new amount changes the detail, the balance and the total of the day', async () => {
    await fixtures.addWallet('bank', 1_000_000);
    await openChange(/^Kopi/, lunch(), coffee());
    await enterAmount('2', '0', '000');
    await saveChange();
    await expectDetail('−Rp 20.000');
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(80_000));
    await testRouter.back();
    expect(screen).toHavePathname('/records');
    expect(await screen.findByText(text('−Rp 52.000'))).toBeOnTheScreen();
  });

  it('CAT-5: a new wallet changes the two balances', async () => {
    await fixtures.addWallet('Dompet digital', 100_000, { type: 'digital' });
    await openChange(/^Kopi/, coffee());
    await press('Dompet, Tunai');
    await choose(/^Dompet digital/);
    await saveChange();
    await expectDetail('−Rp 18.000');
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(100_000));
    expect(await fixtures.balanceOf('Dompet digital')).toEqual(rupiah(82_000));
  });

  it('CAT-5: a new category and a new name of an income', async () => {
    await openChange(/^Gaji/, fixtures.income({ walletId: 'Tunai' }));
    expect(screen.queryByRole('button', { name: /^Bagi ke/ })).toBeNull();
    await typeName('Bonus akhir tahun');
    await press('Kategori, Gaji');
    await choose(/^Bonus/);
    await saveChange();
    await expectDetail('+Rp 50.000', 'salary');
    expect(await screen.findByLabelText('Kategori, Bonus')).toBeOnTheScreen();
    expect(screen.getByText('Bonus akhir tahun')).toBeOnTheScreen();
  });

  it('CAT-5: the filter shows the record in its new category only', async () => {
    await openChange(/^Kopi/, coffee());
    await press('Kategori, Makan & Minum');
    await choose(/^Hiburan/);
    await saveChange();
    await testRouter.back();
    await press(/^Kategori, Semua/);
    await choose(/^Hiburan/);
    expect(await button(/^Kopi/)).toBeOnTheScreen();
    await press('Kategori, Hiburan');
    await choose(/^Makan & Minum/);
    expect(await screen.findByText('Tidak ada hasil')).toBeOnTheScreen();
  });

  it('CAT-5: a date in a different month moves the record and keeps the balance', async () => {
    await context.database.run('UPDATE wallets SET opening_date = ?', ['2026-11-01']);
    await fixtures.addWallet('bank', 1_000_000);
    await openChange(/^Kopi/, lunch(), coffee({ date: parseLocalDate('2026-12-01') }));
    await press('Tanggal, 1 Des 2026');
    await press('Bulan sebelumnya');
    await press(/30 Nov/);
    await press(/^Pakai /);
    await saveChange();
    await expectDetail('−Rp 18.000');
    expect(await getPeriodTotals(context, december)).toMatchObject({ moneyOut: rupiah(32_000) });
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(82_000));
    await testRouter.back();
    await button(/^Makan siang/);
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Kopi/ })).toBeNull());
    await press(/^Bulan, /);
    await choose(/^November/);
    expect(await button(/^Kopi/)).toBeOnTheScreen();
  });

  it.each([
    ['an expense', /^Kopi/, coffee],
    ['an income', /^Gaji/, () => fixtures.income({ walletId: 'Tunai' })],
    ['a transfer', /^Tarik tunai/, () => fixtures.transfer({ destinationWalletId: 'Tunai' })],
  ])('decision 71: the page of %s has no control for the type', async (_name, row, entry) => {
    await fixtures.addWallet('bank', 1_000_000);
    await openChange(row, entry());
    const types = /^(Pengeluaran|Pemasukan|Transfer)$|Ganti jenis/;
    expect(screen.queryByRole('button', { name: types })).toBeNull();
    expect(screen.queryByRole('radio', { name: types })).toBeNull();
  });

  it('CAT-2: refuses an amount of zero and keeps the record', async () => {
    await openChange(/^Kopi/, coffee());
    await enterAmount();
    await typeName('Kopi susu');
    await saveChange();
    expect(await screen.findByLabelText('Isi nominal di atas nol')).toBeOnTheScreen();
    expect(screen.getByLabelText('Nama')).toHaveDisplayValue('Kopi susu');
    expect(await getRecord(context, 'coffee')).toMatchObject({
      amount: rupiah(18_000),
      name: 'Kopi',
    });
    await enterAmount('2', '0', '000');
    expect(screen.queryByLabelText('Isi nominal di atas nol')).toBeNull();
  });

  it.each([
    [' ', 'Isi nama dulu, misalnya Kopi'],
    ['a'.repeat(51), 'Nama paling panjang 50 huruf'],
  ])('CAT-11: refuses the name "%s" and keeps the amount', async (name, message) => {
    await openChange(/^Kopi/, coffee());
    await enterAmount('2', '0', '000');
    await typeName(name);
    await saveChange();
    expect(await screen.findByLabelText(`Nama: ${message}`)).toBeOnTheScreen();
    expect(await button('Nominal, Rp 20.000')).toBeOnTheScreen();
    expect(await getRecord(context, 'coffee')).toMatchObject({ amount: rupiah(18_000) });
    await typeName('Kopi susu');
    expect(screen.queryByLabelText(`Nama: ${message}`)).toBeNull();
  });

  it('CAT-5: a return without a save changes nothing', async () => {
    await openChange(/^Kopi/, coffee());
    await enterAmount('2', '0', '000');
    await press('Kembali');
    await press('Buang');
    await expectDetail('−Rp 18.000');
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(82_000));
  });

  it('PRD 4.4: moves the opening balance to the new date and keeps the balance', async () => {
    const openingDate = parseLocalDate('2026-12-21');
    await fixtures.addWallet('Uang harian', 100_000, { openingDate });
    await openChange(/^Kopi/, coffee({ walletId: 'Uang harian', amount: rupiah(25_500) }));
    await press('Tanggal, 21 Des 2026');
    await press(/19 Des/);
    await press(/^Pakai /);
    await saveChange();
    expect(await screen.findByText(/Saldo awal Uang harian dicatat 21 Des\./)).toBeOnTheScreen();
    await press('Ganti tanggal catatan');
    await press(/^Pakai 19 Des/);
    await saveChange();
    await press('Majukan saldo awal ke 19 Des');
    await expectDetail('−Rp 25.500');
    expect(await fixtures.wallet('Uang harian')).toMatchObject({
      openingBalance: rupiah(100_000),
      openingDate: '2026-12-19',
      balance: rupiah(74_500),
    });
  });

  it('PRD 4.4: the back button of the phone closes the question and keeps the form', async () => {
    const openingDate = parseLocalDate('2026-12-21');
    await fixtures.addWallet('Uang harian', 100_000, { openingDate });
    await openChange(/^Kopi/, coffee({ walletId: 'Uang harian' }));
    await press('Tanggal, 21 Des 2026');
    await press(/19 Des/);
    await press(/^Pakai /);
    await saveChange();
    expect(await screen.findByText('Sebelum saldo awal')).toBeOnTheScreen();
    await goBackFromSheet();
    expect(screen.queryByText('Sebelum saldo awal')).toBeNull();
    expect(screen.queryByText('Desember 2026')).toBeNull();
    expect(await button('Tanggal, 19 Des 2026')).toBeOnTheScreen();
    expect(await getRecord(context, 'coffee')).toMatchObject({ date: '2026-12-21' });
  });

  it.each([
    ['income', /^Gaji/, 'Gaji'],
    ['transfer', /^Tarik tunai/, 'Tarik tunai'],
  ] as const)('U-7: the example of an empty name for an %s', async (type, row, example) => {
    await fixtures.addWallet('bank', 1_000_000);
    await openChange(
      row,
      type === 'income'
        ? fixtures.income({ walletId: 'Tunai' })
        : fixtures.transfer({ walletId: 'bank', destinationWalletId: 'Tunai' }),
    );
    await typeName(' ');
    await saveChange();
    expect(
      await screen.findByLabelText(`Nama: Isi nama dulu, misalnya ${example}`),
    ).toBeOnTheScreen();
  });

  it('decision 72: tells the user that an archived wallet is active again', async () => {
    await fixtures.addWallet('Uang harian', 18_000);
    await saveRecord(context, coffee({ walletId: 'Uang harian' }));
    await archiveWallet(context, 'Uang harian');
    await archiveCategory(context, fixtures.category('food'));
    await openChange(/^Kopi/);
    expect(await button('Dompet, Uang harian')).toBeOnTheScreen();
    expect(await button('Kategori, Makan & Minum')).toBeOnTheScreen();
    await enterAmount('1', '0', '000');
    await saveChange();
    await expectDetail('−Rp 10.000');
    expect(await screen.findByText('Uang harian aktif lagi')).toBeOnTheScreen();
    expect(screen.getByText(text('Saldonya sekarang Rp 8.000.'))).toBeOnTheScreen();
    await press('Tutup');
    await waitFor(() => expect(screen.queryByText('Uang harian aktif lagi')).toBeNull());
  });

  it('uses the new wallet that the user adds', async () => {
    await openChange(/^Kopi/, coffee());
    await typeName('Kopi susu');
    await press('Dompet, Tunai');
    await press(/^Tambah dompet/);
    await fireEvent.press(await screen.findByText('Simpan dompet'));
    expect(await button('Dompet, Dompet kerja')).toBeOnTheScreen();
    expect(screen.getByLabelText('Nama')).toHaveDisplayValue('Kopi susu');
    await saveChange();
    await expectDetail('−Rp 18.000');
    expect(await fixtures.balanceOf('Dompet kerja')).toEqual(rupiah(32_000));
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(100_000));
  });

  it('CAT-9: a failed save keeps the input, and the next one saves it', async () => {
    await openChange(/^Kopi/, coffee());
    await enterAmount('2', '0', '000');
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await saveChange();
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    await press('Kembali ke catatan');
    expect(await button('Nominal, Rp 20.000')).toBeOnTheScreen();
    await saveChange();
    await expectDetail('−Rp 20.000');
  });

  it('a record that does not exist shows a calm page', async () => {
    await renderRouter(pages, {
      initialUrl: '/records/unknown/edit',
      wrapper: createWrapper(context),
    });
    expect(await screen.findByText('Catatan tidak ditemukan')).toBeOnTheScreen();
    await press('Lihat transaksi');
    expect(screen).toHavePathname('/records');
  });

  it('decision 74: an adjustment opens its detail and not the change page', async () => {
    await saveAdjustment(context, {
      id: 'adjustment',
      walletId: 'Tunai',
      shownRealBalance: rupiah(90_000),
    });
    await renderRouter(pages, {
      initialUrl: '/records/adjustment/edit',
      wrapper: createWrapper(context),
    });
    expect(await button('Sesuaikan saldo lagi')).toBeOnTheScreen();
    expect(screen).toHavePathname('/records/adjustment');
  });
});

describe('the change of a transfer', () => {
  const cashWithdrawal = (values: Partial<TransferInput> = {}) =>
    fixtures.transfer({ walletId: 'Rekening Utama', destinationWalletId: 'Tunai', ...values });
  const expectBalances = async (...amounts: number[]) =>
    expect(
      await Promise.all(['Rekening Utama', 'Tunai', 'Digital'].map(fixtures.balanceOf)),
    ).toEqual(amounts.map(rupiah));
  const fee = () => rupiah(2_500);
  const moneyOut = async () => (await getPeriodTotals(context, december)).moneyOut;

  beforeEach(async () => {
    await fixtures.addWallet('Rekening Utama', 1_000_000, { type: 'bank' });
    await fixtures.addWallet('Digital', 0, { type: 'digital' });
  });

  it('CAT-5: a new amount changes the two balances', async () => {
    await openChange(/^Tarik tunai/, cashWithdrawal());
    expect(screen.queryByRole('button', { name: /^Kategori/ })).toBeNull();
    expect(await button('Biaya transfer, Tidak ada')).toBeOnTheScreen();
    await expectBalances(950_000, 150_000, 0);
    await enterAmount('6', '0', '000');
    await saveChange();
    await expectDetail('Rp 60.000', 'transfer');
    await expectBalances(940_000, 160_000, 0);
  });

  it('CAT-5: a new destination changes the old and the new wallet', async () => {
    await openChange(/^Tarik tunai/, cashWithdrawal());
    await press('Ke, Tunai');
    expect(screen.getByRole('radio', { name: /^Rekening Utama/ })).toBeDisabled();
    await choose(/^Digital/);
    await saveChange();
    await expectDetail('Rp 50.000', 'transfer');
    expect(await screen.findByLabelText('Ke, Digital')).toBeOnTheScreen();
    await expectBalances(950_000, 100_000, 50_000);
  });

  it('CAT-5: a new source changes the old and the new wallet', async () => {
    await openChange(/^Tarik tunai/, cashWithdrawal({ destinationWalletId: 'Digital' }));
    await press('Dari, Rekening Utama');
    expect(screen.getByRole('radio', { name: /^Digital/ })).toBeDisabled();
    await choose(/^Tunai/);
    await saveChange();
    await expectDetail('Rp 50.000', 'transfer');
    await expectBalances(1_000_000, 50_000, 50_000);
  });

  it('decision 90: "Tukar Dari dan Ke" changes the direction and moves the fee', async () => {
    await openChange(/^Tarik tunai/, cashWithdrawal({ fee: fee() }));
    await press('Tukar Dari dan Ke');
    expect(await button('Dari, Tunai')).toBeOnTheScreen();
    expect(await button('Ke, Rekening Utama')).toBeOnTheScreen();
    await saveChange();
    await expectDetail('Rp 50.000', 'transfer');
    await expectBalances(1_050_000, 47_500, 0);
  });

  it('PRD 4.3: a new fee changes the source and the money out', async () => {
    await openChange(/^Tarik tunai/, cashWithdrawal({ fee: fee() }));
    await expectBalances(947_500, 150_000, 0);
    await press('Biaya transfer, Rp 2.500');
    expect(screen.getByText('Dicatat sebagai pengeluaran Biaya admin.')).toBeOnTheScreen();
    for (let digit = 0; digit < 4; digit += 1) await pressLast('Hapus angka');
    for (const key of ['5', '000']) await pressLast(key);
    expect(
      screen.getByText(text('Total berkurang Rp 55.000 dari Rekening Utama.')),
    ).toBeOnTheScreen();
    await pressLast('Simpan');
    await saveChange();
    await expectDetail('Rp 50.000', 'transfer');
    expect(await screen.findByLabelText(text('Biaya transfer, Rp 5.000'))).toBeOnTheScreen();
    await expectBalances(945_000, 150_000, 0);
    expect(await moneyOut()).toEqual(rupiah(5_000));
  });

  it('PRD 4.3: "Hapus biaya" removes the fee and its row', async () => {
    await openChange(/^Tarik tunai/, cashWithdrawal({ fee: fee() }));
    await press('Biaya transfer, Rp 2.500');
    await press('Hapus biaya');
    expect(await button('Biaya transfer, Tidak ada')).toBeOnTheScreen();
    await saveChange();
    await expectDetail('Rp 50.000', 'transfer');
    await expectBalances(950_000, 150_000, 0);
    expect(await moneyOut()).toEqual(rupiah(0));
    await testRouter.back();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Biaya transfer/ })).toBeNull(),
    );
    expect(await button(/^Tarik tunai/)).toBeOnTheScreen();
  });

  it('PRD 4.4: asks about the two wallets, and the fee gets the new date', async () => {
    await context.database.run('UPDATE wallets SET opening_date = ?', ['2026-12-21']);
    await openChange(/^Tarik tunai/, cashWithdrawal({ fee: fee() }));
    await press('Tanggal, 21 Des 2026');
    await press(/20 Des/);
    await press(/^Pakai /);
    await saveChange();
    await press('Majukan saldo awal ke 20 Des');
    await expectDetail('Rp 50.000', 'transfer');
    await expectBalances(947_500, 150_000, 0);
    for (const id of ['Rekening Utama', 'Tunai']) {
      expect(await fixtures.wallet(id)).toMatchObject({ openingDate: '2026-12-20' });
    }
    expect(await fixtures.wallet('Digital')).toMatchObject({ openingDate: '2026-12-21' });
    const rows = await context.database.all<{ local_date: string }>(
      'SELECT local_date FROM records',
    );
    expect(rows).toEqual([{ local_date: '2026-12-20' }, { local_date: '2026-12-20' }]);
  });

  it('uses the new wallet on the side that asks for it', async () => {
    await openChange(/^Tarik tunai/, cashWithdrawal());
    await press('Ke, Tunai');
    await press(/^Tambah dompet/);
    await fireEvent.press(await screen.findByText('Simpan dompet'));
    expect(await button('Ke, Dompet kerja')).toBeOnTheScreen();
    expect(await button('Dari, Rekening Utama')).toBeOnTheScreen();
  });

  it('decision 72: keeps an archived destination and makes it active again', async () => {
    await fixtures.addWallet('Lama', 0);
    await saveRecord(context, cashWithdrawal({ destinationWalletId: 'Lama' }));
    await saveRecord(
      context,
      fixtures.expense({ walletId: 'Lama', amount: rupiah(50_000), name: 'Kado' }),
    );
    await archiveWallet(context, 'Lama');
    await openChange(/^Tarik tunai/);
    expect(await button('Ke, Lama')).toBeOnTheScreen();
    await enterAmount('6', '0', '000');
    await saveChange();
    await expectDetail('Rp 60.000', 'transfer');
    expect(await screen.findByText('Lama aktif lagi')).toBeOnTheScreen();
  });
});

describe('the change of a split expense', () => {
  const groceries = () =>
    ({
      id: 'groceries',
      type: 'expense',
      amount: rupiah(100_000),
      name: 'Belanja dapur',
      date: parseLocalDate('2026-12-21'),
      walletId: 'Belanja',
      parts: [
        { categoryId: fixtures.category('food'), amount: rupiah(70_000) },
        { categoryId: fixtures.category('house'), amount: rupiah(30_000) },
      ],
    }) satisfies EntryInput;
  const openSplit = async () => {
    await press('Kategori, Dibagi 2 kategori');
    await press(/^Bagi ke beberapa kategori/);
  };

  beforeEach(async () => {
    await fixtures.addWallet('Belanja', 500_000);
    await openChange(/^Belanja dapur/, groceries());
  });

  it('R-4.2: refuses a new amount with the old split, and saves the correct split', async () => {
    await enterAmount('1', '2', '0', '000');
    await saveChange();
    expect(
      await screen.findByLabelText('Kategori: Pembagian belum sesuai. Periksa lagi.'),
    ).toBeOnTheScreen();
    expect(await getRecord(context, 'groceries')).toMatchObject({ amount: rupiah(100_000) });
    expect(await fixtures.balanceOf('Belanja')).toEqual(rupiah(400_000));

    await openSplit();
    expect(screen.getByText(text('Sisa Rp 20.000 belum dibagi'))).toBeOnTheScreen();
    await press('Nominal Rumah, Rp 30.000');
    for (let digit = 0; digit < 5; digit += 1) await pressLast('Hapus angka');
    for (const key of ['5', '0', '000']) await pressLast(key);
    await pressLast('Simpan');
    expect(screen.getByText('Semua sudah dibagi')).toBeOnTheScreen();
    await pressLast('Simpan');
    await saveChange();
    await expectDetail('−Rp 120.000', 'groceries');
    expect(await fixtures.balanceOf('Belanja')).toEqual(rupiah(380_000));
    expect(await getRecord(context, 'groceries')).toMatchObject({
      kind: 'split',
      parts: [{ amount: rupiah(70_000) }, { amount: rupiah(50_000) }],
    });
  });

  it('CAT-5: a different name keeps the split', async () => {
    await typeName('Belanja bulanan');
    await saveChange();
    await expectDetail('−Rp 100.000', 'groceries');
    expect(await getRecord(context, 'groceries')).toMatchObject({
      kind: 'split',
      name: 'Belanja bulanan',
      parts: [{ amount: rupiah(70_000) }, { amount: rupiah(30_000) }],
    });
  });

  it('CAT-5: one category replaces the split', async () => {
    await press('Kategori, Dibagi 2 kategori');
    await choose(/^Rumah/);
    expect(await button('Kategori, Rumah')).toBeOnTheScreen();
    await saveChange();
    await expectDetail('−Rp 100.000', 'groceries');
    expect(await getRecord(context, 'groceries')).toMatchObject({
      kind: 'expense',
      category: { builtInKey: 'house' },
    });
    expect(await fixtures.balanceOf('Belanja')).toEqual(rupiah(400_000));
  });

  it('CAT-2: an amount of zero does not open the split', async () => {
    await enterAmount();
    await openSplit();
    expect(screen.queryByRole('header', { name: 'Bagi kategori' })).toBeNull();
    expect(screen.getByLabelText('Isi nominal di atas nol')).toBeOnTheScreen();
  });
});
