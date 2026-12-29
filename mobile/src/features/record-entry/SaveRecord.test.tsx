import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { hasRecords } from '@/data/records/recordTotals';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { pressTogether } from '@/test/pressTogether';
import { createWrapper } from '@/test/renderWithData';
import { NewRecordScreen } from './NewRecordScreen';

let context: TestData;
let fixtures: RecordFixtures;

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const choose = (name: string | RegExp) => fireEvent.press(screen.getByRole('radio', { name }));
const nameInput = () => screen.getByLabelText('Nama');
const isSaved = () => screen.findByText('Tersimpan');

const countRecords = async () => {
  const rows = await context.database.all<{ id: string }>('SELECT id FROM records');
  return rows.length;
};

const pages = {
  _layout: PageStack,
  index: () => <Text>Beranda</Text>,
  'records/new': NewRecordScreen,
  'records/[id]/saved': () => <Text>Tersimpan</Text>,
};

async function openForm() {
  await renderRouter(pages, { initialUrl: '/', wrapper: createWrapper(context) });
  await testRouter.push('/records/new');
  await screen.findByRole('button', { name: 'Pengeluaran' });
}

async function typeAmount(...keys: string[]) {
  for (const key of keys) await press(key);
}

async function enterCoffee() {
  await typeAmount('1', '8', '000');
  await fireEvent.changeText(nameInput(), 'Kopi');
  await press('Kategori, Pilih kategori');
  await choose(/^Makan & Minum/);
}

beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
});

async function goBackFromSheet() {
  const [modal] = screen.container.queryAll(
    ({ props }) => 'onRequestClose' in props && props.visible !== false,
  );
  await fireEvent(modal!, 'requestClose');
}

describe('save of a new record', () => {
  beforeEach(async () => {
    await fixtures.addWallet('Tunai', 100_000);
    await openForm();
  });

  it('CAT-1: an expense makes the balance of its wallet smaller', async () => {
    await enterCoffee();
    await press('Simpan');
    await isSaved();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(82_000));
  });

  it('CAT-2: saves all digits of fast keys, also with "Simpan" right after them', async () => {
    await fireEvent.changeText(nameInput(), 'Kopi');
    await press('Kategori, Pilih kategori');
    await choose(/^Makan & Minum/);
    await pressTogether('1', '2', '3', '4', '5', 'Hapus angka', 'Simpan');
    await isSaved();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(98_766));
  });

  it('CAT-1: an income makes the balance of its wallet larger', async () => {
    await press('Pengeluaran');
    await choose('Pemasukan');
    await typeAmount('5', '0', '000');
    await fireEvent.changeText(nameInput(), 'Gaji');
    await press('Kategori, Pilih kategori');
    await choose(/^Gaji/);
    await press('Simpan');
    await isSaved();
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(150_000));
  });

  it('CAT-2: shows all errors together next to the fields', async () => {
    await press('Simpan');
    expect(await screen.findByText('Isi nominal di atas nol')).toBeOnTheScreen();
    expect(screen.getByText('Isi nama dulu, misalnya Kopi')).toBeOnTheScreen();
    expect(button('Kategori, Pilih kategori, Wajib dipilih')).toBeOnTheScreen();
    expect(screen.getAllByRole('alert')).toHaveLength(3);
    expect(await hasRecords(context)).toBe(false);
  });

  it('U-7: the example of an empty name follows the type', async () => {
    await press('Simpan');
    expect(await screen.findByText('Isi nama dulu, misalnya Kopi')).toBeOnTheScreen();
    await press('Pengeluaran');
    await choose('Pemasukan');
    expect(screen.getByText('Isi nama dulu, misalnya Gaji')).toBeOnTheScreen();
    expect(screen.queryByText('Isi nama dulu, misalnya Kopi')).toBeNull();
  });

  it('CAT-2: keeps the input, and a correction removes only its error', async () => {
    await fireEvent.changeText(nameInput(), 'Kopi');
    await press('Simpan');
    expect(await screen.findByText('Isi nominal di atas nol')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Kopi');
    await typeAmount('1', '8', '000');
    expect(screen.queryByText('Isi nominal di atas nol')).toBeNull();
    expect(screen.getByText('Wajib dipilih')).toBeOnTheScreen();
    await press(/^Kategori, /);
    await choose(/^Makan & Minum/);
    expect(screen.queryByRole('alert')).toBeNull();
    await press('Simpan');
    await isSaved();
  });

  it('CAT-2: refuses a name of 51 characters and keeps all its text', async () => {
    const name = 'Belanja bulanan keluarga di Pasar Minggu dan Blok M';
    await enterCoffee();
    await fireEvent.changeText(nameInput(), name);
    await press('Simpan');
    expect(await screen.findByText('Nama paling panjang 50 huruf')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue(name);
    await fireEvent.changeText(nameInput(), 'Belanja bulanan keluarga di Pasar Minggu dan Depok');
    await press('Simpan');
    await isSaved();
  });

  it('CAT-8: two fast taps make one record', async () => {
    await enterCoffee();
    const { write } = context.database;
    let start = () => {};
    const isStarted = new Promise<void>((resolve) => {
      start = resolve;
    });
    jest.spyOn(context.database, 'write').mockImplementation(async (work) => {
      await isStarted;
      return write(work);
    });
    await press('Simpan');
    await press('Simpan');
    await act(async () => start());
    await isSaved();
    expect(await countRecords()).toBe(1);
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(82_000));
    await testRouter.back('/');
    expect(screen.getByText('Beranda')).toBeOnTheScreen();
  });

  it('CAT-2: a failed save keeps the form, and a new try makes one record', async () => {
    await enterCoffee();
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('disk full'));
    await press('Simpan');
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    expect(screen.getByText('Isianmu masih ada.')).toBeOnTheScreen();
    await press('Kembali ke catatan');
    expect(screen.queryByText('Belum tersimpan')).toBeNull();
    expect(nameInput()).toHaveDisplayValue('Kopi');
    expect(screen.getByLabelText('Nominal, Rp\u00a018.000')).toBeOnTheScreen();
    expect(await hasRecords(context)).toBe(false);

    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('disk full'));
    await press('Simpan');
    await screen.findByText('Belum tersimpan');
    await press('Coba lagi');
    await isSaved();
    expect(await countRecords()).toBe(1);
  });
});

describe('a record from before the opening balance', () => {
  const openingOf = async (id: string) => {
    const wallet = await fixtures.wallet(id);
    return [wallet?.openingBalance, wallet?.openingDate, wallet?.balance];
  };

  async function selectDay(from: string, day: RegExp) {
    await press(from);
    await press(day);
    await press(/^Pakai/);
  }

  beforeEach(async () => {
    await fixtures.addWallet('Uang harian', 100_000, { openingDate: parseLocalDate('2026-12-21') });
    await openForm();
    await typeAmount('2', '5', '5', '0', '0');
    await fireEvent.changeText(nameInput(), 'Makan siang');
    await press('Kategori, Pilih kategori');
    await choose(/^Makan & Minum/);
  });

  it('PRD 4.4: moves the opening balance and keeps the balance', async () => {
    await selectDay('Pribadi · Hari ini', /19 Des/);
    await press('Simpan');
    expect(
      await screen.findByText(
        'Saldo awal Uang harian dicatat 21 Des. Kalau dimajukan ke 19 Des, saldo sekarang tetap sama.',
      ),
    ).toBeOnTheScreen();
    expect(await countRecords()).toBe(0);
    await press('Majukan saldo awal ke 19 Des');
    await isSaved();
    expect(await openingOf('Uang harian')).toEqual([
      rupiah(125_500),
      '2026-12-19',
      rupiah(100_000),
    ]);
  });

  it('PRD 4.4: moves the opening balance for an income', async () => {
    await press('Pengeluaran');
    await choose('Pemasukan');
    await press('Kategori, Pilih kategori');
    await choose(/^Gaji/);
    await selectDay('Pribadi · Hari ini', /19 Des/);
    await press('Simpan');
    await screen.findByText('Sebelum saldo awal');
    await press('Majukan saldo awal ke 19 Des');
    await isSaved();
    expect(await openingOf('Uang harian')).toEqual([rupiah(74_500), '2026-12-19', rupiah(100_000)]);
  });

  it('PRD 4.4: opens the calendar and keeps the input', async () => {
    await selectDay('Pribadi · Hari ini', /19 Des/);
    await press('Simpan');
    await screen.findByText('Sebelum saldo awal');
    await press('Ganti tanggal catatan');
    expect(screen.queryByText('Sebelum saldo awal')).toBeNull();
    expect(screen.getByText('Desember 2026')).toBeOnTheScreen();
    await press(/21 Des/);
    await press(/^Pakai/);
    expect(button('Pribadi · Hari ini')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Makan siang');
    expect(await openingOf('Uang harian')).toEqual([
      rupiah(100_000),
      '2026-12-21',
      rupiah(100_000),
    ]);
    await press('Simpan');
    await isSaved();
    expect(await fixtures.balanceOf('Uang harian')).toEqual(rupiah(74_500));
  });

  it('PRD 4.4: the back button of the phone closes the question and keeps the form', async () => {
    await selectDay('Pribadi · Hari ini', /19 Des/);
    await press('Simpan');
    await screen.findByText('Sebelum saldo awal');
    await goBackFromSheet();
    expect(screen.queryByText('Sebelum saldo awal')).toBeNull();
    expect(screen.queryByText('Desember 2026')).toBeNull();
    expect(button(/^Pribadi · .*19 Des/)).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Makan siang');
    expect(await hasRecords(context)).toBe(false);
    await press('Simpan');
    expect(await screen.findByText('Sebelum saldo awal')).toBeOnTheScreen();
  });

  it('PRD 4.4: does not ask on the day of the opening balance', async () => {
    await press('Simpan');
    await isSaved();
    expect(await fixtures.balanceOf('Uang harian')).toEqual(rupiah(74_500));
  });

  it('PRD 4.4: changes nothing when the move fails, and tries the move again', async () => {
    await selectDay('Pribadi · Hari ini', /19 Des/);
    await press('Simpan');
    await screen.findByText('Sebelum saldo awal');
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('disk full'));
    await press('Majukan saldo awal ke 19 Des');
    await screen.findByText('Belum tersimpan');
    expect(await countRecords()).toBe(0);
    expect(await openingOf('Uang harian')).toEqual([
      rupiah(100_000),
      '2026-12-21',
      rupiah(100_000),
    ]);
    await press('Coba lagi');
    await isSaved();
    expect(await openingOf('Uang harian')).toEqual([
      rupiah(125_500),
      '2026-12-19',
      rupiah(100_000),
    ]);
  });
});
