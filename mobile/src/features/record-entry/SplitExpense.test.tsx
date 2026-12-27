import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { PageStack } from '@/components/PageStack';
import { createRecordFixtures, type RecordFixtures } from '@/data/records/recordFixtures';
import { getRecord } from '@/data/records/recordRepository';
import { hasRecords } from '@/data/records/recordTotals';
import { rupiah } from '@/domain/money';
import { createTestData, type TestData } from '@/test/createTestData';
import { createWrapper } from '@/test/renderWithData';
import { NewRecordScreen } from './NewRecordScreen';

let context: TestData;
let fixtures: RecordFixtures;

const pages = {
  _layout: PageStack,
  index: () => <Text>Beranda</Text>,
  'records/new': NewRecordScreen,
  'records/[id]/saved': () => <Text>Tersimpan</Text>,
};

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
const pressLast = (name: string) =>
  fireEvent.press(screen.getAllByRole('button', { name }).at(-1)!);
const choose = (name: string | RegExp) =>
  fireEvent.press(screen.getAllByRole('radio', { name }).at(-1)!);
const nameInput = () => screen.getByLabelText('Nama');

async function typeAmount(...keys: string[]) {
  for (const key of keys) await press(key);
}

async function openSplit() {
  await press(/^Kategori, /);
  await press(/^Bagi ke beberapa kategori/);
}

async function selectFood() {
  await press('Kategori, Pilih kategori');
  await choose(/^Makan & Minum/);
}

async function enterPart(...keys: string[]) {
  for (const key of keys) await pressLast(key);
  await pressLast('Simpan');
}

async function splitInTwo() {
  await selectFood();
  await openSplit();
  await press('Nominal Makan & Minum, Isi nominal');
  await enterPart('7', '0', '000');
  await press('Tambah kategori');
  await choose(/^Rumah/);
  await enterPart('3', '0', '000');
}

beforeEach(async () => {
  context = await createTestData();
  fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('Tunai', 500_000);
  await renderRouter(pages, { initialUrl: '/', wrapper: createWrapper(context) });
  await testRouter.push('/records/new');
  await screen.findByRole('button', { name: 'Pengeluaran' });
  await fireEvent.changeText(nameInput(), 'Belanja dapur');
});

describe('split of an expense with an amount', () => {
  beforeEach(() => typeAmount('1', '0', '0', '000'));

  it('R-4.1: saves one record with its parts and changes the balance one time', async () => {
    await splitInTwo();
    expect(screen.getByText('Semua sudah dibagi')).toBeOnTheScreen();
    await pressLast('Simpan');
    expect(button('Kategori, 2 kategori')).toBeOnTheScreen();
    expect(screen.getByLabelText('Nominal, Rp\u00a0100.000')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Belanja dapur');
    expect(await hasRecords(context)).toBe(false);
    await press('Simpan');
    await screen.findByText('Tersimpan');
    expect(await fixtures.balanceOf('Tunai')).toEqual(rupiah(400_000));
    const rows = await context.database.all<{ id: string }>('SELECT id FROM records');
    expect(rows).toHaveLength(1);
    expect(await getRecord(context, rows[0]!.id)).toMatchObject({
      kind: 'split',
      amount: rupiah(100_000),
      parts: [
        { category: { builtInKey: 'food' }, amount: rupiah(70_000) },
        { category: { builtInKey: 'house' }, amount: rupiah(30_000) },
      ],
    });
  });

  it('R-4.1: the category of the form is the first part with no amount', async () => {
    await selectFood();
    await openSplit();
    expect(screen.getByRole('header', { name: 'Bagi kategori' })).toBeOnTheScreen();
    expect(button('Nominal Makan & Minum, Isi nominal')).toBeOnTheScreen();
    expect(screen.getByText('Sisa Rp\u00a0100.000 belum dibagi')).toBeOnTheScreen();
  });

  it('R-4.1: a form with no category starts with no part', async () => {
    await openSplit();
    expect(screen.queryByRole('button', { name: /^Nominal / })).toBeNull();
    expect(screen.getByText('Sisa Rp\u00a0100.000 belum dibagi')).toBeOnTheScreen();
  });

  it('R-4.2: refuses an incomplete split and stays open', async () => {
    await selectFood();
    await openSplit();
    await pressLast('Simpan');
    expect(screen.getByText('Pilih minimal dua kategori')).toBeOnTheScreen();
    expect(button('Nominal Makan & Minum, Isi nominal')).toBeOnTheScreen();
  });

  it('R-4.2: refuses the save after a change of the amount and keeps the parts', async () => {
    await splitInTwo();
    await pressLast('Simpan');
    for (let digit = 0; digit < 6; digit += 1) await press('Hapus angka');
    await typeAmount('1', '2', '0', '000');
    await press('Simpan');
    expect(
      await screen.findByLabelText('Kategori, 2 kategori, Pembagian belum sesuai. Periksa lagi.'),
    ).toBeOnTheScreen();
    expect(await hasRecords(context)).toBe(false);
    await openSplit();
    expect(screen.getByLabelText('Makan & Minum, 58%')).toBeOnTheScreen();
    expect(screen.getByLabelText('Rumah, 25%')).toBeOnTheScreen();
    expect(screen.getByText('Sisa Rp\u00a020.000 belum dibagi')).toBeOnTheScreen();
    expect(button('Nominal Makan & Minum, Rp\u00a070.000')).toBeOnTheScreen();
  });

  it('R-4.1: a return changes nothing', async () => {
    await selectFood();
    await openSplit();
    await press('Kembali');
    expect(screen.queryByRole('header', { name: 'Bagi kategori' })).toBeNull();
    expect(button('Kategori, Makan & Minum')).toBeOnTheScreen();
    expect(screen.getByLabelText('Nominal, Rp\u00a0100.000')).toBeOnTheScreen();
    expect(nameInput()).toHaveDisplayValue('Belanja dapur');
  });
});

it('R-4.1: an amount of Rp 0 does not open the split', async () => {
  await openSplit();
  expect(screen.queryByRole('header', { name: 'Bagi kategori' })).toBeNull();
  expect(screen.getByText('Isi nominal di atas nol')).toBeOnTheScreen();
  expect(nameInput()).toHaveDisplayValue('Belanja dapur');
});
