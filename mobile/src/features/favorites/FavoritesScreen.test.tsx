import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { addFavorite, listFavorites } from '@/data/favorites/favoriteRepository';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import type { EntryType } from '@/domain/records/recordType';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { FavoritesScreen } from './FavoritesScreen';

const NAME_50 = 'Belanja bulanan keluarga di Pasar Minggu dan Depok';
const NAME_51 = 'Belanja bulanan keluarga di Pasar Minggu dan Blok M';

let context: TestData;

beforeEach(async () => {
  context = await createTestData();
});

afterEach(() => jest.restoreAllMocks());

const pages = {
  _layout: PageStack,
  index: () => <Text>Beranda</Text>,
  'favorites/[type]': FavoritesScreen,
};

const show = (initialUrl = '/favorites/expense') =>
  renderRouter(pages, { initialUrl, wrapper: createWrapper(context) });
const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
const nameInput = () => screen.getByLabelText('Nama');
const enter = (name: string) => fireEvent.changeText(nameInput(), name);

const add = async (type: EntryType, ...names: string[]) => {
  for (const name of names) await addFavorite(context, { id: `${type} ${name}`, type, name });
};

const savedNames = async (type: EntryType) =>
  (await listFavorites(context))[type].map(({ name }) => name);

const saveCoffee = async () => {
  const fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('Tunai', 100_000);
  const record = fixtures.expense({ walletId: 'Tunai', name: 'Kopi' });
  await saveRecord(context, record);
  return record.id;
};

describe('list', () => {
  it('UMUM-3: an empty page explains the next step', async () => {
    await show();
    expect(await screen.findByText('Belum ada favorit')).toBeOnTheScreen();
    expect(
      screen.getByText('Simpan nama yang sering kamu catat, misalnya Kopi.'),
    ).toBeOnTheScreen();
    await press('Tambah favorit');
    expect(screen.getByRole('header', { name: 'Tambah favorit' })).toBeOnTheScreen();
  });

  it.each([
    ['income', 'Gaji'],
    ['transfer', 'Tarik tunai'],
  ])('UMUM-3: an empty page of the type %s has the example %s', async (type, example) => {
    await show(`/favorites/${type}`);
    expect(
      await screen.findByText(`Simpan nama yang sering kamu catat, misalnya ${example}.`),
    ).toBeOnTheScreen();
  });

  it('R-3.3: shows only the favorites of the type, the last used one first', async () => {
    await add('income', 'Gaji', 'Bonus');
    await add('expense', 'Kopi');
    await show('/favorites/income');
    expect(await screen.findByText('Ketuk nama untuk memakainya saat mencatat.')).toBeOnTheScreen();
    expect(screen.queryByText('Kopi')).toBeNull();
    const rows = screen.getAllByRole('button', { name: /^(Gaji|Bonus)$/ });
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual(['Bonus', 'Gaji']);
  });
});

describe('add', () => {
  it('R-3.3: adds the name without its edge spaces to the list of the type', async () => {
    await show('/favorites/income?add=1');
    expect(await screen.findByText('Hanya nama yang disimpan.')).toBeOnTheScreen();
    await enter('  Gaji ');
    await press('Simpan');
    expect(await button('Gaji')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Nama')).toBeNull();
    expect(await savedNames('income')).toEqual(['Gaji']);
    expect(await savedNames('expense')).toEqual([]);
  });

  it.each(['', '   '])('U-7: refuses the empty name "%s"', async (name) => {
    await show('/favorites/expense?add=1');
    await screen.findByLabelText('Nama');
    await enter(name);
    await press('Simpan');
    expect(await screen.findByText('Isi nama dulu, misalnya Kopi')).toBeOnTheScreen();
    await enter('K');
    expect(screen.queryByText('Isi nama dulu, misalnya Kopi')).toBeNull();
    expect(await savedNames('expense')).toEqual([]);
  });

  it.each([
    ['income', 'Isi nama dulu, misalnya Gaji'],
    ['transfer', 'Isi nama dulu, misalnya Tarik tunai'],
  ])('U-7: the example of an empty name for %s', async (type, message) => {
    await show(`/favorites/${type}?add=1`);
    await screen.findByLabelText('Nama');
    await press('Simpan');
    expect(await screen.findByText(message)).toBeOnTheScreen();
  });

  it('U-22: accepts 50 characters, and keeps the text of 51 characters', async () => {
    await show('/favorites/expense?add=1');
    await screen.findByLabelText('Nama');
    await enter(NAME_51);
    await press('Simpan');
    expect(await screen.findByText('Nama paling panjang 50 huruf')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue(NAME_51);
    await enter(NAME_50);
    await press('Simpan');
    expect(await button(NAME_50)).toBeOnTheScreen();
    expect(await savedNames('expense')).toEqual([NAME_50]);
  });

  it('U-21: refuses an equal name in the same list only', async () => {
    await add('expense', 'Kopi');
    await add('income', 'Bonus');
    await show();
    await press('Tambah favorit');
    await enter(' kopi ');
    await press('Simpan');
    expect(await screen.findByText('Favorit Kopi sudah ada. Pakai nama lain.')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue(' kopi ');
    expect(await savedNames('expense')).toEqual(['Kopi']);
    await enter('Bonus');
    await press('Simpan');
    expect(await button('Bonus')).toBeOnTheScreen();
    expect(await savedNames('expense')).toEqual(['Bonus', 'Kopi']);
    expect(await savedNames('income')).toEqual(['Bonus']);
  });

  it('two fast taps add one favorite', async () => {
    await show('/favorites/expense?add=1');
    await screen.findByLabelText('Nama');
    await enter('Kopi');
    const { write } = context.database;
    let finish = () => {};
    const isReady = new Promise<void>((resolve) => (finish = resolve));
    jest.spyOn(context.database, 'write').mockImplementation(async (work) => {
      await isReady;
      return write.call(context.database, work);
    });
    await press('Simpan');
    await press('Simpan');
    await act(async () => finish());
    expect(await button('Kopi')).toBeOnTheScreen();
    expect(await savedNames('expense')).toEqual(['Kopi']);
  });

  it('CAT-2: a failed write keeps the name', async () => {
    await show('/favorites/expense?add=1');
    await screen.findByLabelText('Nama');
    await enter('Kopi');
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await press('Simpan');
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Nama')).toBeNull();
    await fireEvent.press(screen.getAllByRole('button', { name: 'Kembali' }).at(-1)!);
    expect(await screen.findByLabelText('Nama')).toHaveDisplayValue('Kopi');
    await press('Simpan');
    expect(await button('Kopi')).toBeOnTheScreen();
  });

  it('a new panel starts empty', async () => {
    await add('expense', 'Kopi');
    await show();
    await press('Tambah favorit');
    await enter('Pulsa');
    await press('Tutup');
    await press('Tambah favorit');
    expect(nameInput()).toHaveDisplayValue('');
  });
});

describe('change and delete', () => {
  it('R-3.2: a new name does not change an old record', async () => {
    const id = await saveCoffee();
    await add('expense', 'Kopi', 'Bensin');
    await show();
    await press('Ubah Kopi');
    expect(screen.getByRole('header', { name: 'Ubah favorit' })).toBeOnTheScreen();
    expect(screen.getByText('Catatan lama tidak berubah.')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Kopi');
    await enter('Kopi pagi');
    await press('Simpan');
    expect(await button('Kopi pagi')).toBeOnTheScreen();
    expect(await savedNames('expense')).toEqual(['Bensin', 'Kopi pagi']);
    expect(await getRecord(context, id)).toMatchObject({ name: 'Kopi' });
  });

  it('R-3.3: accepts the same name with other capital letters', async () => {
    await add('expense', 'kopi', 'Bensin');
    await show();
    await press('Ubah kopi');
    await enter('BENSIN');
    await press('Simpan');
    expect(await screen.findByText('Favorit Bensin sudah ada. Pakai nama lain.')).toBeOnTheScreen();
    await enter('Kopi');
    await press('Simpan');
    expect(await button('Kopi')).toBeOnTheScreen();
  });

  it('AKSES-6: a deletion asks first and does not change an old record', async () => {
    const id = await saveCoffee();
    await add('expense', 'Kopi');
    await show();
    await press('Ubah Kopi');
    await press('Hapus favorit');
    expect(screen.getByRole('header', { name: 'Hapus favorit Kopi?' })).toBeOnTheScreen();
    expect(screen.getByText('Catatan lama tidak berubah.')).toBeOnTheScreen();
    expect(await savedNames('expense')).toEqual(['Kopi']);
    await press('Batal');
    expect(await savedNames('expense')).toEqual(['Kopi']);
    await press('Hapus favorit');
    await press('Hapus');
    expect(await screen.findByText('Belum ada favorit')).toBeOnTheScreen();
    expect(screen.queryByText('Hapus favorit Kopi?')).toBeNull();
    expect(await savedNames('expense')).toEqual([]);
    expect(await getRecord(context, id)).toMatchObject({ name: 'Kopi' });
  });
});
