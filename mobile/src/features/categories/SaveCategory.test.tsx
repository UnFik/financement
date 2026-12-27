import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { PageStack } from '@/components/PageStack';
import {
  addBuiltInCategories,
  archiveCategory,
  listCategories,
} from '@/data/categories/categoryRepository';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import type { CategoryType } from '@/data/types';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { AddCategoryScreen } from './AddCategoryScreen';
import { CategoriesScreen } from './CategoriesScreen';
import { nameOf } from './categoryRows';
import { ChangeCategoryScreen } from './ChangeCategoryScreen';

const ENTERTAINMENT = 'f9396c57-eb17-5a51-a0b3-0743fd7d9137';
let context: TestData;
beforeEach(async () => {
  context = await createTestData();
  await addBuiltInCategories(context);
});

const pages = {
  _layout: PageStack,
  'categories/index': CategoriesScreen,
  'categories/new': AddCategoryScreen,
  'categories/[id]': ChangeCategoryScreen,
};
const show = (initialUrl: string) =>
  renderRouter(pages, { initialUrl, wrapper: createWrapper(context) });
const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
const enter = async (name: string) =>
  fireEvent.changeText(await screen.findByLabelText('Nama'), name);
const namesOf = async (type: CategoryType) => (await listCategories(context))[type].map(nameOf);

describe('AddCategoryScreen', () => {
  it('CAT-7: a new category is in its own list only', async () => {
    await show('/categories');
    await fireEvent.changeText(await screen.findByLabelText('Cari kategori'), 'Olahraga');
    await press('Tambah Olahraga');
    expect(await screen.findByLabelText('Nama')).toHaveDisplayValue('Olahraga');
    await press('Ikon, Kategori. Ketuk untuk mengganti');
    await fireEvent.press(screen.getByRole('radio', { name: 'Olahraga' }));
    expect(await button('Ikon, Olahraga. Ketuk untuk mengganti')).toBeOnTheScreen();
    await press('Simpan');
    expect(await screen.findByText('Olahraga ditambahkan')).toBeOnTheScreen();
    expect(screen.getByText('Bisa dipilih untuk pengeluaran baru.')).toBeOnTheScreen();
    expect(screen.getByText('10 aktif')).toBeOnTheScreen();
    expect(await namesOf('expense')).toContain('Olahraga');
    expect(await namesOf('income')).not.toContain('Olahraga');
    expect((await listCategories(context)).expense.at(-1)?.icon).toBe('sport');
    await press('Lihat semua kategori');
    expect(await screen.findByText('4 aktif')).toBeOnTheScreen();
  });

  it('CAT-7: the same name is allowed in the other list', async () => {
    await show('/categories/new');
    await press('Pemasukan');
    await enter('Hiburan');
    await press('Simpan');
    expect(await screen.findByText('Bisa dipilih untuk pemasukan baru.')).toBeOnTheScreen();
    expect(screen.getByText('5 aktif')).toBeOnTheScreen();
    expect(await namesOf('income')).toContain('Hiburan');
  });

  it('CAT-4: shows what is wrong with the name and keeps the input', async () => {
    await show('/categories/new');
    await press('Simpan');
    expect(await screen.findByText('Isi nama kategori dulu, misalnya Olahraga')).toBeOnTheScreen();
    await enter(' hiburan ');
    expect(screen.queryByText('Isi nama kategori dulu, misalnya Olahraga')).toBeNull();
    await press('Simpan');
    expect(
      await screen.findByText('Kategori Hiburan sudah ada. Pakai nama lain.'),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Nama')).toHaveDisplayValue(' hiburan ');
    await enter('a'.repeat(51));
    await press('Simpan');
    expect(await screen.findByText('Nama paling panjang 50 huruf')).toBeOnTheScreen();
    expect(await namesOf('expense')).toHaveLength(9);
  });

  it('CAT-7: the name of an archived category is taken', async () => {
    await archiveCategory(context, ENTERTAINMENT);
    await show('/categories/new');
    await enter('HIBURAN');
    await press('Simpan');
    expect(
      await screen.findByText('Kategori Hiburan sudah ada. Pakai nama lain.'),
    ).toBeOnTheScreen();
  });

  it('CAT-8: two fast taps make one category', async () => {
    await show('/categories/new');
    await enter('Olahraga');
    const { write } = context.database;
    let finish = () => {};
    const isReady = new Promise<void>((resolve) => (finish = resolve));
    jest.spyOn(context.database, 'write').mockImplementation(async (work) => {
      await isReady;
      return write.call(context.database, work);
    });
    await press('Simpan');
    await fireEvent.press(screen.getByRole('button', { name: 'Simpan' }));
    await act(async () => finish());
    await screen.findByText('Olahraga ditambahkan');
    expect(await namesOf('expense')).toHaveLength(10);
  });
});

describe('ChangeCategoryScreen', () => {
  it('CAT-13: an old record shows the new name', async () => {
    const fixtures = await createRecordFixtures(context);
    await fixtures.addWallet('Tunai', 100_000);
    const record = fixtures.expense({ walletId: 'Tunai', categoryId: ENTERTAINMENT });
    await saveRecord(context, record);
    await show('/categories');
    await press('Hiburan, Aktif');
    expect(await screen.findByText('Catatan lama ikut memakai nama baru.')).toBeOnTheScreen();
    await enter('Hobi');
    await press('Ikon, Musik. Ketuk untuk mengganti');
    await fireEvent.press(screen.getByRole('radio', { name: 'Bintang' }));
    await press('Simpan');
    expect(await button('Hobi, Aktif')).toBeOnTheScreen();
    expect(screen.getByText('9 aktif')).toBeOnTheScreen();
    expect(screen).toHavePathname('/categories');
    expect(await getRecord(context, record.id)).toMatchObject({
      category: { name: 'Hobi', icon: 'star' },
    });
  });

  it('CAT-7: a category can keep its own name with other letters', async () => {
    await show(`/categories/${ENTERTAINMENT}`);
    await enter('HIBURAN');
    await press('Simpan');
    expect(await button('HIBURAN, Aktif')).toBeOnTheScreen();
  });

  it('CAT-2: a failed write keeps the input', async () => {
    await show(`/categories/${ENTERTAINMENT}`);
    await enter('Hobi');
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await press('Simpan');
    expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
    await press('Coba lagi');
    expect(await button('Hobi, Aktif')).toBeOnTheScreen();
  });
});
