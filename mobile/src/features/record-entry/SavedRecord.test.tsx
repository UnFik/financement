import { fireEvent } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import type { EntryInput } from '@/data/types';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { NewRecordScreen } from './NewRecordScreen';
import { SavedRecordScreen } from './SavedRecordScreen';

let context: TestData;
let fixtures: RecordFixtures;

const DetailPage = () => <Text>{`Detail ${useLocalSearchParams<{ id: string }>().id}`}</Text>;

const pages = {
  _layout: PageStack,
  index: () => <Text>Beranda</Text>,
  'records/index': () => <Text>Transaksi</Text>,
  'records/new': NewRecordScreen,
  'records/[id]/index': DetailPage,
  'records/[id]/saved': SavedRecordScreen,
};

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const choose = (name: string | RegExp) => fireEvent.press(screen.getByRole('radio', { name }));

const openPages = () => renderRouter(pages, { initialUrl: '/', wrapper: createWrapper(context) });

async function openSaved(input: EntryInput) {
  await saveRecord(context, input);
  await openPages();
  await testRouter.push(`/records/${input.id}/saved`);
  await screen.findByText('Catatan tersimpan');
}

const expectTexts = (...texts: string[]) => {
  for (const text of texts) expect(screen.getByText(text)).toBeOnTheScreen();
};

beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('bank', 1_000_000, { name: 'Rekening Utama', type: 'bank' });
  await fixtures.addWallet('cash', 200_000, { name: 'Tunai' });
});

describe('values of a saved record', () => {
  it('AKSES-6: an expense', async () => {
    await openSaved(fixtures.expense());
    expectTexts(
      'Tersimpan satu kali',
      'Kopi ·',
      'Rp\u00a018.000',
      '\u2212Rp\u00a018.000',
      'Kopi',
      'Pengeluaran',
      'Senin, 21 Des 2026',
      'Tunai',
      'Makan & Minum',
    );
  });

  it('AKSES-6: an income', async () => {
    await openSaved(
      fixtures.income({ amount: rupiah(5_000_000), name: 'Gaji bulanan', walletId: 'bank' }),
    );
    expectTexts(
      'Gaji bulanan ·',
      'Rp\u00a05.000.000',
      '+Rp\u00a05.000.000',
      'Pemasukan',
      'Senin, 21 Des 2026',
      'Rekening Utama',
      'Gaji',
    );
  });

  it('AKSES-6: a transfer has two wallets and the fee, and no category', async () => {
    await openSaved(fixtures.transfer({ fee: rupiah(2_500) }));
    expectTexts(
      'Tarik tunai ·',
      'Transfer',
      'Dari',
      'Rekening Utama',
      'Ke',
      'Tunai',
      'Biaya transfer',
      'Rp\u00a02.500',
    );
    expect(screen.getAllByText('Rp\u00a050.000')).toHaveLength(2);
    expect(screen.queryByText('Kategori')).toBeNull();
    expect(screen.queryByText('Dompet')).toBeNull();
  });

  it('AKSES-6: a transfer without a fee has no row for the fee', async () => {
    await openSaved(fixtures.transfer());
    expectTexts('Dari', 'Rekening Utama', 'Ke', 'Tunai');
    expect(screen.queryByText(/^Biaya/)).toBeNull();
    expect(screen.queryByText('Tidak ada')).toBeNull();
  });

  it('AKSES-6: a split expense', async () => {
    await openSaved(
      fixtures.expense({
        amount: rupiah(100_000),
        parts: [
          { categoryId: fixtures.category('food'), amount: rupiah(70_000) },
          { categoryId: fixtures.category('house'), amount: rupiah(30_000) },
        ],
      }),
    );
    expectTexts('\u2212Rp\u00a0100.000', 'Dibagi 2 kategori');
  });

  it('has one next step when the record does not exist', async () => {
    await openPages();
    await testRouter.push('/records/one/saved');
    expect(await screen.findByText('Catatan tidak ditemukan')).toBeOnTheScreen();
    expect(screen.queryByText('Catatan tersimpan')).toBeNull();
    await press('Selesai');
    expect(screen).toHavePathname('/');
  });
});

describe('after a save', () => {
  async function saveCoffee() {
    await openPages();
    await testRouter.push('/records');
    await testRouter.push('/records/new');
    await screen.findByRole('button', { name: 'Pengeluaran' });
    for (const key of ['1', '8', '000']) await press(key);
    await fireEvent.changeText(screen.getByLabelText('Nama'), 'Kopi');
    await press('Kategori, Pilih kategori');
    await choose(/^Makan & Minum/);
    await press('Simpan');
    await screen.findByText('Kopi ·');
  }

  it('CAT-8: the back button of the phone opens Beranda and not the form', async () => {
    await saveCoffee();
    await testRouter.back('/');
    expect(screen.getByText('Beranda')).toBeOnTheScreen();
    expect(testRouter.canGoBack()).toBe(false);
  });

  it.each(['Selesai', 'Kembali'])('CAT-8: "%s" opens Beranda and not the form', async (name) => {
    await saveCoffee();
    await press(name);
    expect(screen).toHavePathname('/');
    expect(testRouter.canGoBack()).toBe(false);
  });

  it('opens the detail of the record and comes back', async () => {
    await openSaved(fixtures.expense());
    await press(/Senin, 21 Des 2026/);
    expect(await screen.findByText('Detail coffee')).toBeOnTheScreen();
    await testRouter.back('/records/coffee/saved');
  });
});
