import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { useGlobalSearchParams } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { addFavorite, listFavorites } from '@/data/favorites/favoriteRepository';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import type { EntryType } from '@/domain/records/recordType';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { NewRecordScreen } from './NewRecordScreen';

let context: TestData;

const FavoritesPage = () => {
  const { type, add } = useGlobalSearchParams<{ type: string; add?: string }>();
  return <Text>{`Favorit ${type} ${add ?? 'daftar'}`}</Text>;
};

const pages = {
  _layout: PageStack,
  index: () => <Text>Beranda</Text>,
  'records/new': NewRecordScreen,
  'favorites/[type]': FavoritesPage,
};

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const nameInput = () => screen.getByLabelText('Nama');

const add = async (type: EntryType, ...names: string[]) => {
  for (const name of names) await addFavorite(context, { id: `${type} ${name}`, type, name });
};

const savedNames = async (type: EntryType) =>
  (await listFavorites(context))[type].map(({ name }) => name);

function shownNames(names: readonly string[]) {
  return screen
    .getAllByRole('button')
    .map(({ props }) => String(props.accessibilityLabel))
    .filter((label) => names.includes(label) || label === 'Tambah');
}

async function openForm() {
  await testRouter.push('/records/new');
  await screen.findByRole('button', { name: 'Pengeluaran' });
}

async function selectType(from: string, to: string) {
  await press(from);
  await fireEvent.press(screen.getByRole('radio', { name: to }));
}

const layout = (width: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height: 48 } } });

async function measure(names: readonly string[], width: number) {
  await act(async () => {
    for (const name of names) {
      const chip = screen.queryByRole('button', { name });
      if (chip) await fireEvent(chip, 'layout', layout(width));
    }
    await fireEvent(button('Tambah').parent!, 'layout', layout(130));
  });
}

beforeEach(async () => {
  context = await createTestData();
  const fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('Tunai', 100_000);
  await fixtures.addWallet('Rekening Utama', 100_000, { type: 'bank' });
  jest
    .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
    .mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1 });
  await renderRouter(pages, { initialUrl: '/', wrapper: createWrapper(context) });
});

afterEach(() => jest.restoreAllMocks());

describe('favorites on the form', () => {
  it('R-3.3: shows only the button "Tambah" without favorites', async () => {
    await openForm();
    expect(shownNames([])).toEqual(['Tambah']);
  });

  it('R-3.3: shows only the favorites of the type and keeps the name', async () => {
    await add('expense', 'Kopi');
    await add('income', 'Gaji');
    await add('transfer', 'Tarik tunai');
    const all = ['Kopi', 'Gaji', 'Tarik tunai'];
    await openForm();
    expect(shownNames(all)).toEqual(['Kopi', 'Tambah']);
    await press('Kopi');
    await selectType('Pengeluaran', 'Pemasukan');
    expect(shownNames(all)).toEqual(['Gaji', 'Tambah']);
    expect(nameInput()).toHaveDisplayValue('Kopi');
    await selectType('Pemasukan', 'Transfer');
    expect(shownNames(all)).toEqual(['Tarik tunai', 'Tambah']);
  });

  it('R-3.3: shows two rows at most, and "Tambah" is the last button', async () => {
    const names = Array.from({ length: 10 }, (_, index) => `Nama ${index}`);
    await add('expense', ...names);
    await openForm();
    await measure(names, 100);
    expect(shownNames(names)).toEqual(['Nama 9', 'Nama 8', 'Nama 7', 'Nama 6', 'Nama 5', 'Tambah']);
  });

  it('R-3.3: shows one row at most for a transfer', async () => {
    const names = Array.from({ length: 10 }, (_, index) => `Nama ${index}`);
    await add('transfer', ...names);
    await openForm();
    await selectType('Pengeluaran', 'Transfer');
    await measure(names, 100);
    expect(shownNames(names)).toEqual(['Nama 9', 'Nama 8', 'Tambah']);
  });

  it('R-3.3: a long name stays on one line next to "Tambah"', async () => {
    const name = 'Belanja bulanan keluarga di Pasar Minggu dan Depok';
    await add('transfer', name);
    await openForm();
    await selectType('Pengeluaran', 'Transfer');
    await measure([name], 350);
    expect(shownNames([name])).toEqual([name, 'Tambah']);
    expect(button(name)).toHaveStyle({ maxWidth: 220 });
    expect(screen.getByText(name)).toHaveProp('numberOfLines', 1);
  });

  it('R-3.1: a tap fills only the name', async () => {
    await add('expense', 'Kopi');
    await openForm();
    for (const key of ['1', '8', '000']) await press(key);
    await press('Kategori, Pilih kategori');
    await fireEvent.press(screen.getByRole('radio', { name: /^Makan & Minum/ }));
    await press('Kopi');
    expect(nameInput()).toHaveDisplayValue('Kopi');
    expect(screen.getByLabelText('Nominal, Rp\u00a018.000')).toBeOnTheScreen();
    expect(button('Kategori, Makan & Minum')).toBeOnTheScreen();
    expect(button('Dompet, Tunai')).toBeOnTheScreen();
    expect(button('Pribadi · Hari ini')).toBeOnTheScreen();
  });

  it('AKSES-1: only an equal name has the mark', async () => {
    await add('expense', 'Bensin', 'Kopi');
    await openForm();
    expect(button('Kopi')).not.toBeSelected();
    await press('Kopi');
    expect(button('Kopi')).toBeSelected();
    expect(button('Bensin')).not.toBeSelected();
    await fireEvent.changeText(nameInput(), 'Kopi susu');
    expect(button('Kopi')).not.toBeSelected();
    await fireEvent.changeText(nameInput(), 'kopi');
    expect(button('Kopi')).not.toBeSelected();
  });

  it('R-3.3f: the last used favorite is first at the next start of the form', async () => {
    const names = ['Kopi', 'Bensin', 'Parkir'];
    await add('expense', 'Parkir', 'Bensin', 'Kopi');
    await openForm();
    expect(shownNames(names)).toEqual(['Kopi', 'Bensin', 'Parkir', 'Tambah']);
    await press('Parkir');
    expect(await savedNames('expense')).toEqual(['Parkir', 'Kopi', 'Bensin']);
    expect(shownNames(names)).toEqual(['Kopi', 'Bensin', 'Parkir', 'Tambah']);
    await press('Tutup');
    await press('Buang');
    await waitFor(() => expect(screen).toHavePathname('/'));
    await openForm();
    expect(shownNames(names)).toEqual(['Parkir', 'Kopi', 'Bensin', 'Tambah']);
  });

  it('R-3.3h: a typed name does not change the order', async () => {
    await add('expense', 'Bensin', 'Kopi');
    await openForm();
    await fireEvent.changeText(nameInput(), 'Bensin');
    expect(button('Bensin')).toBeSelected();
    expect(await savedNames('expense')).toEqual(['Kopi', 'Bensin']);
  });

  it('opens the page of the type, and "Tambah" opens it with the panel', async () => {
    await openForm();
    await press('Favorit');
    expect(await screen.findByText('Favorit expense daftar')).toBeOnTheScreen();
    await testRouter.back('/records/new');
    await selectType('Pengeluaran', 'Pemasukan');
    await press('Tambah');
    expect(await screen.findByText('Favorit income 1')).toBeOnTheScreen();
  });
});
