import { screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { nextStart, type BudgetFixtures } from '@/test/budgetFixtures';
import { resetWindow, setWindow } from '@/test/setWindow';
import { choose, press, pressKeys, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';
import { topPage } from '@/test/topPage';

const spoken = () => jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
const said = (announce: ReturnType<typeof spoken>, text: RegExp) =>
  expect(announce).toHaveBeenCalledWith(expect.stringMatching(text), expect.anything());

async function budgets() {
  const fixtures = await createBudgetApp();
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('entertainment', 1_000_000);
  await spend(fixtures, 'food', 2_680_000);
  await spend(fixtures, 'entertainment', 420_000);
  return fixtures;
}

async function open(fixtures: BudgetFixtures, url = '/budgets') {
  await setWindow({ width: 360, height: 640, fontScale: 2 });
  await startApp(fixtures.data, url);
}

const card = /^Makan & Minum, ! 107%, Lebih Rp 180\.000/;

afterEach(resetWindow);

it('AKSES-3: keeps "Anggaran", a category and the move panel complete at 200%', async () => {
  await open(await budgets());

  expect(await screen.findByRole('button', { name: card })).toBeOnTheScreen();
  expect(screen.getByText('! 107%')).toBeOnTheScreen();
  expect(screen.getByText('Hiburan')).toBeOnTheScreen();
  await press('Tutup Rp 180.000 dari Hiburan');
  for (const text of ['Rp 2.500.000 jadi Rp 2.680.000', 'Terpakai 51% · Sisa Rp 400.000']) {
    expect(screen.getByText(text)).toBeOnTheScreen();
  }
  expect(screen.getByRole('button', { name: 'Pindahkan Rp 180.000' })).toBeOnTheScreen();
  await press('Batal');
  await press(card);
  expect(await screen.findByRole('button', { name: 'Ubah batas' })).toBeOnTheScreen();
  expect(screen.getByText(/Melebihi batas.*107%/)).toBeOnTheScreen();
});

it('AKSES-3: keeps "Tambah batas" and the copy panel complete at 200%', async () => {
  const fixtures = await budgets();
  fixtures.data.setNow('2027-01-02T09:00:00+07:00');
  await open(fixtures, `/budgets/limit?period=${nextStart}`);

  await press('Salin dari bulan lalu');

  expect(screen.getByText('Makan & Minum')).toBeOnTheScreen();
  expect(screen.getByText('Rp 2.500.000')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Batal' })).toBeOnTheScreen();
});

it('AKSES-4: says that a new limit is saved', async () => {
  const announce = spoken();
  const fixtures = await createBudgetApp();
  await open(fixtures, '/budgets/limit');

  await press('Kategori, Pilih kategori');
  await choose(/^Hiburan/);
  await press('Batas, Rp 0');
  await pressKeys('1', '000', '000', 'Simpan');
  await press('Simpan batas');

  expect(await screen.findByText('Batas tersimpan')).toBeOnTheScreen();
  said(announce, /^Batas tersimpan/);
});

it('AKSES-4: says that a limit is copied', async () => {
  const announce = spoken();
  const fixtures = await budgets();
  fixtures.data.setNow('2027-01-02T09:00:00+07:00');
  await open(fixtures, `/budgets/limit?period=${nextStart}`);

  await press('Salin dari bulan lalu');
  await press('Salin batas');

  expect(await screen.findByText('Batas disalin')).toBeOnTheScreen();
  said(announce, /^Batas disalin/);
});

it('AKSES-4: says that a limit is moved', async () => {
  const announce = spoken();
  await open(await budgets());

  await press('Tutup Rp 180.000 dari Hiburan');
  await press('Pindahkan Rp 180.000');

  expect(await screen.findByText('Batas dipindah')).toBeOnTheScreen();
  said(announce, /^Batas dipindah/);
});

type Host = ReturnType<typeof topPage>;

const textOf = (node: Host): string =>
  node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');
const nameOf = (node: Host): string => node.props.accessibilityLabel ?? textOf(node);
const controls = () =>
  topPage().queryAll(({ props }) => ['button', 'radio'].includes(props.accessibilityRole));
const cutTexts = () =>
  topPage()
    .queryAll(({ props }) => props.numberOfLines > 0 && !props.adjustsFontSizeToFit)
    .map(textOf);
const expectNamed = (...names: string[]) => {
  const spokenNames = controls().map((control) => nameOf(control).replace(/\s/g, ' '));
  expect(spokenNames).toEqual(expect.arrayContaining(names));
  expect(spokenNames).not.toContain('');
  expect(cutTexts()).toEqual([]);
};

it('AKSES-3: names each control and cuts no text on the budget pages at 200%', async () => {
  await open(await budgets());
  await screen.findByRole('button', { name: card });
  expectNamed(
    'Tambah batas',
    'Periode sebelumnya',
    'Periode berikutnya',
    'Hiburan, 42%, Sisa Rp 580.000',
    'Tutup Rp 180.000 dari Hiburan',
  );

  await press('Tutup Rp 180.000 dari Hiburan');
  expectNamed('Tutup', 'Hiburan, Sisa Rp 580.000', 'Pindahkan Rp 180.000', 'Batal');

  await press('Batal');
  await press(card);
  await screen.findByRole('button', { name: 'Ubah batas' });
  expectNamed('Kembali', 'Ubah batas');

  await press('Ubah batas');
  expectNamed('Batas, Rp 2.500.000', 'Kategori, Makan & Minum', 'Simpan batas', 'Hapus batas');
});

it('AKSES-3: names each control of "Tambah batas" and the copy panel at 200%', async () => {
  const fixtures = await budgets();
  fixtures.data.setNow('2027-01-02T09:00:00+07:00');
  await open(fixtures, `/budgets/limit?period=${nextStart}`);
  await screen.findByRole('button', { name: 'Salin dari bulan lalu' });
  expectNamed('Kembali', 'Batas, Rp 0', 'Kategori, Pilih kategori', 'Simpan batas');

  await press('Salin dari bulan lalu');
  expectNamed('Tutup', 'Salin batas', 'Batal');
});
