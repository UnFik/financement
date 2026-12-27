import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import {
  addBuiltInCategories,
  archiveCategory,
  listCategories,
} from '@/data/categories/categoryRepository';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { CategoriesScreen } from './CategoriesScreen';

let context: TestData;
beforeEach(async () => {
  context = await createTestData();
  await addBuiltInCategories(context);
});

const Page = () => null;
async function show() {
  await renderRouter(
    {
      'categories/index': CategoriesScreen,
      'categories/new': Page,
      'categories/archived': Page,
      'categories/[id]': Page,
    },
    { initialUrl: '/categories', wrapper: createWrapper(context) },
  );
  await screen.findByText('Kategori');
}
const button = (name: string) => screen.getByRole('button', { name });
const search = (text: string) => fireEvent.changeText(screen.getByLabelText('Cari kategori'), text);
async function clearSearch(place: 'in the field' | 'below the list') {
  const buttons = screen.getAllByRole('button', { name: 'Hapus pencarian' });
  const pressed = buttons.at(place === 'in the field' ? 0 : -1);
  expect(buttons).toHaveLength(2);
  if (pressed) await fireEvent.press(pressed);
}

describe('CategoriesScreen', () => {
  it('PRD 2.1: shows the categories of the two lists with their numbers', async () => {
    await show();
    expect(screen.getByText('9 aktif')).toBeOnTheScreen();
    expect(screen.getByText('4 aktif')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /, Aktif$/ })).toHaveLength(13);
    expect(screen.getAllByRole('button', { name: 'Lainnya, Aktif' })).toHaveLength(2);
    await fireEvent.press(button('Hiburan, Aktif'));
    expect(screen).toHavePathname('/categories/f9396c57-eb17-5a51-a0b3-0743fd7d9137');
  });

  it('CAT-7: counts the archived categories', async () => {
    const { expense } = await listCategories(context);
    await archiveCategory(context, expense[3]?.id ?? '');
    await show();
    expect(screen.getByText('8 aktif')).toBeOnTheScreen();
    expect(screen.getByText('4 aktif')).toBeOnTheScreen();
    await fireEvent.press(button('Diarsipkan, 1 kategori'));
    expect(screen).toHavePathname('/categories/archived');
  });

  it('finds a category by a part of its name', async () => {
    await show();
    await search(' HIB');
    expect(screen.getByText('Hasil')).toBeOnTheScreen();
    expect(screen.getByText('1 kategori')).toBeOnTheScreen();
    expect(button('Hiburan, Pengeluaran')).toBeOnTheScreen();
    expect(screen.queryByText('Gaji')).toBeNull();
    await clearSearch('in the field');
    expect(screen.getByText('9 aktif')).toBeOnTheScreen();
    expect(screen.getByLabelText('Cari kategori')).toHaveDisplayValue('');
  });

  it('UMUM-3: an empty search has two next steps', async () => {
    await show();
    await search('Olahraga');
    expect(screen.getByText('Tidak ada hasil')).toBeOnTheScreen();
    expect(screen.getByText('Coba nama kategori lain.')).toBeOnTheScreen();
    await clearSearch('below the list');
    expect(screen.getByText('9 aktif')).toBeOnTheScreen();
    await search('Olahraga ');
    await fireEvent.press(button('Tambah Olahraga'));
    expect(screen).toHavePathnameWithParams('/categories/new?name=Olahraga');
  });

  it('CAT-4: opens the form for a new category', async () => {
    await show();
    await fireEvent.press(button('Tambah kategori'));
    expect(screen).toHavePathname('/categories/new');
  });
});
