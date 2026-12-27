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
import type { EntryInput } from '@/data/types';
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

  it('decision 71: the page has no control for the type', async () => {
    await openChange(/^Kopi/, coffee());
    expect(screen.queryByRole('button', { name: /Pengeluaran|Ganti jenis/ })).toBeNull();
    expect(screen.queryByRole('radio', { name: /Pemasukan/ })).toBeNull();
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
