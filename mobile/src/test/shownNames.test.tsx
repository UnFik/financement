import { screen, waitFor, within } from '@testing-library/react-native';
import { addCategory, listCategories } from '@/data/categories/categoryRepository';
import { addFavorite } from '@/data/favorites/favoriteRepository';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { refreshShownNames } from '@/data/sync/shownNames';
import { archiveWallet, getWallet, listWallets } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { builtInCategoryNames } from '@/i18n';
import { createTestData, type TestData } from './createTestData';
import { choose, enterText, expectPath, press, startApp } from './startApp';
import { topPage } from './topPage';

const LONG = 'Tabungan liburan keluarga besar ke Danau Singkarak';

let context: TestData;

async function setSameName(
  table: 'wallets' | 'categories' | 'favorites',
  id: string,
  name: string,
) {
  await context.database.write((sql) =>
    sql.run(`UPDATE ${table} SET name = ? WHERE id = ?`, [name, id]),
  );
}

beforeEach(async () => {
  context = await createTestData();
  const fixtures = await createRecordFixtures(context);
  await fixtures.addWallet('first', 100_000, { name: 'Tunai' });
  await fixtures.addWallet('second', 80_000);
  await fixtures.addWallet('envelope', 0, { name: 'Amplop' });
  await fixtures.addWallet('oldEnvelope', 0);
  await fixtures.addWallet('long', 0, { name: LONG });
  await fixtures.addWallet('secondLong', 0);
  await archiveWallet(context, 'oldEnvelope');
  const own = [
    ['firstCoffee', 'expense', 'Kopi kantor'],
    ['secondCoffee', 'expense', 'secondCoffee'],
    ['incomeCoffee', 'income', 'Kopi kantor'],
  ] as const;
  for (const [id, type, name] of own) {
    await addCategory(context, { id, type, name, icon: 'coffee' }, builtInCategoryNames);
  }
  await addFavorite(context, { id: 'firstFavorite', type: 'expense', name: 'Kopi' });
  await addFavorite(context, { id: 'secondFavorite', type: 'expense', name: 'Kopi susu' });
  await addFavorite(context, { id: 'incomeFavorite', type: 'income', name: 'Kopi' });
  await setSameName('wallets', 'second', 'Tunai');
  await setSameName('wallets', 'oldEnvelope', 'Amplop');
  await setSameName('wallets', 'secondLong', LONG);
  await setSameName('categories', 'secondCoffee', 'Kopi kantor');
  await setSameName('favorites', 'secondFavorite', 'Kopi');
  await context.database.write((sql) => refreshShownNames(sql, builtInCategoryNames));
  const records = [
    fixtures.expense({ id: 'fuel', name: 'Bensin', walletId: 'first', categoryId: 'firstCoffee' }),
    fixtures.expense({
      id: 'coffee',
      name: 'Kopi',
      walletId: 'second',
      categoryId: 'secondCoffee',
    }),
    fixtures.transfer({
      id: 'move',
      name: 'Setor',
      walletId: 'first',
      destinationWalletId: 'second',
      amount: rupiah(1_000),
      fee: null,
    }),
  ];
  for (const record of records) await saveRecord(context, record);
});

const savedNames = async (table: string, ...ids: string[]) => {
  const rows = await context.database.all<{ id: string; name: string }>(
    `SELECT id, name FROM ${table}`,
  );
  return ids.map((id) => rows.find((row) => row.id === id)?.name);
};

const plain = (text: unknown) => String(text).replaceAll('\u00a0', ' ');

const labels = () =>
  [...within(topPage()).queryAllByLabelText(/./), ...within(topPage()).queryAllByText(/./)].map(
    ({ props }) => plain(props['accessibilityLabel'] ?? props['aria-label'] ?? props['children']),
  );

const shows = (...texts: RegExp[]) =>
  waitFor(() => {
    const found = labels();
    for (const text of texts) expect(found).toContainEqual(expect.stringMatching(text));
  });

it.each<[string, string, RegExp[]]>([
  ['Beranda', '/', [/^Kopi, Tunai \(2\), /, /^Bensin, Tunai, /, /^Setor, Tunai ke Tunai \(2\), /]],
  ['Transaksi', '/records', [/^Kopi, Tunai \(2\), /, /^Setor, Tunai ke Tunai \(2\), /]],
  ['Dompet', '/wallets', [/Tunai, Rp 81\.000|Tunai, Rp 81/, /Tunai \(2\), Rp 63\.000/]],
  ['Arsip dompet', '/wallets/archived', [/^Amplop \(2\), /, /^Aktifkan Amplop \(2\) lagi$/]],
  ['one wallet', '/wallets/second', [/^Tunai \(2\)$/]],
  ['the balance of a wallet', '/wallets/second/balance', [/Tunai \(2\)/]],
  ['one record', '/records/coffee', [/Tunai \(2\)/, /Kopi kantor \(2\)/]],
  ['one transfer', '/records/move', [/Tunai \(2\)/]],
  ['the change of a record', '/records/coffee/edit', [/Tunai \(2\)/, /Kopi kantor \(2\)/]],
  ['Kategori', '/categories', [/^Kopi kantor, /, /^Kopi kantor \(2\), /]],
  ['Favorit', '/favorites/expense', [/^Kopi$/, /^Kopi \(2\)$/, /^Ubah Kopi \(2\)$/]],
])('SINK-7: %s shows the two names', async (_page, url, texts) => {
  await startApp(context, url);
  await shows(...texts);
});

it('SINK-7: a name of 50 characters keeps room for the number', async () => {
  const shown = `${LONG.slice(0, 46)} (2)`;
  expect(LONG).toHaveLength(50);
  await startApp(context, '/wallets');
  await shows(new RegExp(`^${LONG}, `), new RegExp(`^${shown.replace(/[()]/g, '.')}, `));
});

it('SINK-7: the search and the choices of an entry show the two names', async () => {
  await startApp(context, '/categories');
  await enterText('Cari kategori', 'kantor (2)');
  await shows(/^Kopi kantor \(2\), /);
  expect(labels()).not.toContainEqual(expect.stringMatching(/^Kopi kantor, /));
  await screen.unmount();

  await startApp(context, '/records/new');
  await press(/^Kategori, /);
  await choose(/^Kopi kantor \(2\)/);
  await press(/^Kategori, Kopi kantor \(2\)/);
  await press('Tutup');
  await press(/^Dompet, /);
  await choose(/^Tunai \(2\)/);
  await press(/^Dompet, Tunai \(2\)/);
  await shows(/^Tunai, /);
});

it('SINK-7: the filters of the records show the two names', async () => {
  await startApp(context, '/records');
  await press(/^Dompet, /);
  await choose(/^Tunai \(2\)/);
  await press(/^Dompet, Tunai \(2\)/);
  await press('Tutup');
  await press(/^Kategori, /);
  await choose(/^Kopi kantor \(2\)/);
  await shows(/^Kopi, Tunai \(2\), /, /^Kategori, Kopi kantor \(2\)/);
  expect(labels()).not.toContainEqual(expect.stringMatching(/^Bensin, /));
});

it.each(['Tunai', 'tunai (2) '])('SINK-7: "%s" is refused for a new wallet', async (name) => {
  await startApp(context, '/wallets/new');
  await enterText('Nama dompet', name);
  await press('Simpan');
  await shows(/^Dompet Tunai( \(2\))? sudah ada\. Pakai nama lain\.$/);
  expect(await savedNames('wallets', 'first', 'second')).toEqual(['Tunai', 'Tunai']);
});

it.each(['Kopi kantor', 'KOPI KANTOR (2)'])(
  'SINK-7: "%s" is refused for a new category',
  async (name) => {
    await startApp(context, '/categories/new');
    await enterText('Nama', name);
    await press('Simpan');
    await shows(/^Kategori Kopi kantor( \(2\))? sudah ada\. Pakai nama lain\.$/);
  },
);

it.each(['Kopi', 'kopi (2)'])('SINK-7: "%s" is refused for a new favorite', async (name) => {
  await startApp(context, '/favorites/expense');
  await press('Tambah favorit');
  await enterText('Nama', name);
  await press('Simpan');
  await shows(/^Favorit Kopi( \(2\))? sudah ada\. Pakai nama lain\.$/);
});

it('SINK-7: a save of a wallet without a new name keeps the stored name', async () => {
  await startApp(context, '/wallets/second');
  await press('Ubah dompet');
  await waitFor(() => expect(screen.getByLabelText('Nama dompet')).toHaveDisplayValue('Tunai (2)'));
  await press(/^Saldo awal, /);
  await press('5');
  await press('Simpan');
  await press('Simpan');
  await expectPath(/^\/wallets\/second$/);
  const wallet = await getWallet(context, 'second');
  expect(wallet).toMatchObject({ name: 'Tunai (2)', openingBalance: rupiah(800_005) });
  expect(await savedNames('wallets', 'first', 'second')).toEqual(['Tunai', 'Tunai']);
});

it('SINK-7: a save of a category without a new name keeps the stored name', async () => {
  await startApp(context, '/categories');
  await press(/^Kopi kantor \(2\), /);
  await press(/^Ikon, /);
  await choose('Olahraga');
  await press('Simpan');
  await shows(/^Kopi kantor \(2\), /);
  const { expense } = await listCategories(context);
  expect(expense.find(({ id }) => id === 'secondCoffee')).toMatchObject({ icon: 'sport' });
  expect(await savedNames('categories', 'secondCoffee')).toEqual(['Kopi kantor']);
});

it('SINK-7: a save of a favorite without a new name keeps the stored name', async () => {
  await startApp(context, '/favorites/expense');
  await press('Ubah Kopi (2)');
  expect(await screen.findByLabelText('Nama')).toHaveDisplayValue('Kopi (2)');
  await press('Simpan');
  await shows(/^Kopi$/, /^Kopi \(2\)$/);
  expect(await savedNames('favorites', 'firstFavorite', 'secondFavorite')).toEqual([
    'Kopi',
    'Kopi',
  ]);
});

it('SINK-7: a new name for the second wallet removes the number and moves no money', async () => {
  const before = (await listWallets(context)).map(({ id, balance }) => [id, balance]);
  await startApp(context, '/wallets/second');
  await press('Ubah dompet');
  await enterText('Nama dompet', 'Tunai rumah');
  await press('Simpan');
  await expectPath(/^\/wallets\/second$/);
  expect(await savedNames('wallets', 'first', 'second')).toEqual(['Tunai', 'Tunai rumah']);
  const wallets = await listWallets(context);
  expect(wallets.map(({ name }) => name)).not.toContain('Tunai (2)');
  expect(wallets.map(({ id, balance }) => [id, balance])).toEqual(before);
});
