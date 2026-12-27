import { fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { useState } from 'react';
import { CategoryPanel } from '@/components/CategoryPanel';
import { PageStack } from '@/components/PageStack';
import {
  addBuiltInCategories,
  archiveCategory,
  listCategories,
} from '@/data/categories/categoryRepository';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { useCategories } from '@/hooks/queries/useCategories';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { ArchivedCategoriesScreen } from './ArchivedCategoriesScreen';
import { CategoriesScreen } from './CategoriesScreen';
import { nameOf } from './categoryRows';
import { ChangeCategoryScreen } from './ChangeCategoryScreen';

const ENTERTAINMENT = 'f9396c57-eb17-5a51-a0b3-0743fd7d9137';
let context: TestData;
beforeEach(async () => {
  context = await createTestData();
  await addBuiltInCategories(context);
});

function PanelPage() {
  const [selected, setSelected] = useState<string>();
  const { data } = useCategories();
  return (
    <CategoryPanel
      type="expense"
      isOpen={data !== undefined}
      categories={(data?.expense ?? []).map((item) => ({ ...item, name: nameOf(item) }))}
      selectedId={selected}
      onSelect={setSelected}
      onSplit={jest.fn()}
      onClose={jest.fn()}
    />
  );
}

const pages = {
  _layout: PageStack,
  'categories/index': CategoriesScreen,
  'categories/archived': ArchivedCategoriesScreen,
  'categories/[id]': ChangeCategoryScreen,
  panel: PanelPage,
};
async function show(initialUrl = '/categories') {
  await renderRouter(pages, { initialUrl, wrapper: createWrapper(context) });
}
const button = (name: string) => screen.findByRole('button', { name });
const press = async (name: string) => fireEvent.press(await button(name));
const archivedNames = async () => (await listCategories(context)).archived.map(nameOf);

describe('archive of a category', () => {
  it('AKSES-6: asks first, and Batal keeps the category', async () => {
    await show();
    await press('Hiburan, Aktif');
    await press('Arsipkan kategori');
    expect(await screen.findByText('Arsipkan Hiburan?')).toBeOnTheScreen();
    expect(
      screen.getByText('Tidak muncul lagi di pilihan. Catatan lama tetap memakai namanya.'),
    ).toBeOnTheScreen();
    await press('Batal');
    expect(screen.queryByText('Arsipkan Hiburan?')).toBeNull();
    expect(await archivedNames()).toEqual([]);
    await press('Arsipkan kategori');
    await press('Arsipkan');
    expect(await screen.findByText('8 aktif')).toBeOnTheScreen();
    expect(screen).toHavePathname('/categories');
    expect(await archivedNames()).toEqual(['Hiburan']);
  });

  it('CAT-7: an old record keeps its category', async () => {
    const fixtures = await createRecordFixtures(context);
    await fixtures.addWallet('Tunai', 100_000);
    const record = fixtures.expense({ walletId: 'Tunai', categoryId: ENTERTAINMENT });
    await saveRecord(context, record);
    await show(`/categories/${ENTERTAINMENT}`);
    await press('Arsipkan kategori');
    await press('Arsipkan');
    await screen.findByText('8 aktif');
    expect(await getRecord(context, record.id)).toMatchObject({
      category: { id: ENTERTAINMENT, builtInKey: 'entertainment' },
    });
  });

  it.each([
    [
      'income',
      'Gaji satu-satunya kategori pemasukan yang aktif. Aktifkan atau tambah kategori lain dulu.',
    ],
    [
      'expense',
      'Makan & Minum satu-satunya kategori pengeluaran yang aktif. Aktifkan atau tambah kategori lain dulu.',
    ],
  ] as const)('CAT-7: the last active category of type %s stays active', async (type, text) => {
    const { [type]: categories } = await listCategories(context);
    for (const { id } of categories.slice(1)) await archiveCategory(context, id);
    await show(`/categories/${categories[0]?.id}`);
    await press('Arsipkan kategori');
    await press('Arsipkan');
    expect(await screen.findByText(text)).toBeOnTheScreen();
    expect(screen.queryByText(/^Arsipkan .*\?$/)).toBeNull();
    expect((await listCategories(context))[type]).toHaveLength(1);
  });

  it('CAT-2: a failed write keeps the category and can be tried again', async () => {
    await show(`/categories/${ENTERTAINMENT}`);
    await button('Arsipkan kategori');
    jest.spyOn(context.database, 'write').mockRejectedValueOnce(new Error('full'));
    await press('Arsipkan kategori');
    await press('Arsipkan');
    await press('Coba lagi');
    expect(await screen.findByText('8 aktif')).toBeOnTheScreen();
    expect(await archivedNames()).toEqual(['Hiburan']);
  });

  it('shows a calm page for an unknown category', async () => {
    await show('/categories/one');
    expect(await screen.findByText('Kategori tidak ditemukan')).toBeOnTheScreen();
    await press('Kembali ke Kategori');
    expect(await screen.findByText('9 aktif')).toBeOnTheScreen();
  });
});

describe('ArchivedCategoriesScreen', () => {
  it('CAT-7: an activated category is in the panel again', async () => {
    await archiveCategory(context, ENTERTAINMENT);
    await show('/panel');
    expect(await screen.findByRole('radio', { name: /^Makan & Minum/ })).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: /^Hiburan/ })).toBeNull();
    await testRouter.push('/categories');
    await press('Diarsipkan, 1 kategori');
    expect(await screen.findByLabelText('Hiburan, Pengeluaran')).toBeOnTheScreen();
    await press('Aktifkan Hiburan lagi');
    expect(await screen.findByText('Hiburan aktif lagi')).toBeOnTheScreen();
    expect(screen.getByText('Bisa dipilih untuk catatan baru.')).toBeOnTheScreen();
    expect(screen.getByText('9 aktif')).toBeOnTheScreen();
    expect(screen).toHavePathname('/categories');
    await press('Lihat semua kategori');
    expect(await button('Diarsipkan, 0 kategori')).toBeOnTheScreen();
    await press('Kembali');
    expect(await screen.findByRole('radio', { name: /^Hiburan/ })).toBeOnTheScreen();
  });

  it('shows the whole list after a change from the result page', async () => {
    await archiveCategory(context, ENTERTAINMENT);
    await show();
    await press('Diarsipkan, 1 kategori');
    await press('Aktifkan Hiburan lagi');
    await screen.findByText('Hiburan aktif lagi');
    await press('Hiburan, Aktif');
    await press('Arsipkan kategori');
    await press('Arsipkan');
    expect(await screen.findByText('8 aktif')).toBeOnTheScreen();
    await waitFor(() => expect(screen).toHavePathnameWithParams('/categories'));
  });

  it('UMUM-3: an empty archive has one next step', async () => {
    await show();
    await press('Diarsipkan, 0 kategori');
    expect(await screen.findByText('Belum ada kategori diarsipkan')).toBeOnTheScreen();
    await press('Kembali ke Kategori');
    await waitFor(() => expect(screen).toHavePathname('/categories'));
  });
});
