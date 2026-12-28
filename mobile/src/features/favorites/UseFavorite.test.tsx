import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { addFavorite, listFavorites } from '@/data/favorites/favoriteRepository';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import type { EntryType } from '@/domain/records/recordType';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';

let context: TestData;

const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
const nameInput = () => screen.getByLabelText('Nama');

const add = async (type: EntryType, ...names: string[]) => {
  for (const name of names) await addFavorite(context, { id: `${type} ${name}`, type, name });
};

async function openForm() {
  await testRouter.push('/records/new');
  await button('Pengeluaran');
}

async function fillForm() {
  await openForm();
  for (const key of ['1', '8', '000']) await press(key);
  await press('Kategori, Pilih kategori');
  await fireEvent.press(screen.getByRole('radio', { name: /^Makan & Minum/ }));
}

async function expectForm(name: string) {
  await waitFor(() => expect(screen).toHavePathname('/records/new'));
  expect(nameInput()).toHaveDisplayValue(name);
  expect(screen.getByLabelText('Nominal, Rp\u00a018.000')).toBeOnTheScreen();
  expect(await button('Kategori, Makan & Minum')).toBeOnTheScreen();
  expect(await button('Dompet, Tunai')).toBeOnTheScreen();
  expect(await button('Pribadi · Hari ini')).toBeOnTheScreen();
}

beforeEach(async () => {
  context = await createTestData();
  const fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('Tunai', 100_000);
  await renderRouter('./src/app/(main)', { initialUrl: '/', wrapper: createWrapper(context) });
});

describe('the page "Favorit" and the form', () => {
  it('R-3.1: a tap goes back to the form and fills only the name', async () => {
    await add('expense', 'Pulsa', 'Kopi');
    await fillForm();
    await fireEvent.changeText(nameInput(), 'Lain');
    await press('Favorit');
    await screen.findByText('Ketuk nama untuk memakainya saat mencatat.');
    await press('Pulsa');
    await expectForm('Pulsa');
    const { expense } = await listFavorites(context);
    expect(expense.map(({ name }) => name)).toEqual(['Pulsa', 'Kopi']);
    await testRouter.back();
    await press('Buang');
    await waitFor(() => expect(screen).toHavePathname('/'));
  });

  it('R-3.1: the same favorite fills the name again after a change', async () => {
    await add('expense', 'Pulsa');
    await fillForm();
    await press('Favorit');
    await press('Pulsa');
    await expectForm('Pulsa');
    await fireEvent.changeText(nameInput(), 'Pulsa ibu');
    expect(nameInput()).toHaveDisplayValue('Pulsa ibu');
    await press('Favorit');
    await screen.findByText('Ketuk nama untuk memakainya saat mencatat.');
    await press('Pulsa');
    await expectForm('Pulsa');
  });

  it('R-3.3: "Tambah" adds a favorite, and the form keeps its input', async () => {
    await fillForm();
    await press('Tambah');
    await screen.findByText('Hanya nama yang disimpan.');
    await fireEvent.changeText(nameInput(), 'Kopi susu');
    await press('Simpan');
    await screen.findByText('Ketuk nama untuk memakainya saat mencatat.');
    expect(await button('Kopi susu')).toBeOnTheScreen();
    await testRouter.back('/records/new');
    await expectForm('');
    expect(await button('Kopi susu')).toBeOnTheScreen();
  });

  it('R-3.2: a deleted favorite is not on the form', async () => {
    await add('expense', 'Kopi');
    await openForm();
    await press('Kopi');
    await press('Favorit');
    await press('Ubah Kopi');
    await press('Hapus favorit');
    await press('Hapus');
    await screen.findByText('Belum ada favorit');
    await testRouter.back('/records/new');
    expect(nameInput()).toHaveDisplayValue('Kopi');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Kopi' })).toBeNull());
  });
});
