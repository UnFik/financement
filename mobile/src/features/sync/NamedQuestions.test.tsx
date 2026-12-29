import { choose, heading, openSync, press, screen, shows, waitFor } from '@/test/syncPages';
import { Dimensions } from 'react-native';
import { addCategory, archiveCategory, changeCategory } from '@/data/categories/categoryRepository';
import {
  addFavorite,
  deleteFavorite,
  listFavorites,
  renameFavorite,
  selectFavorite,
} from '@/data/favorites/favoriteRepository';
import { checkAccount } from '@/data/server/accountRepository';
import { testNames } from '@/data/sync/testNames';
import { changeWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { expectPath } from '@/test/startApp';
import { expectEqual } from '@/test/sync/changesOnServer';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';
import { balanceOf, expectNoQuestion, phonesWithRecord } from '@/test/sync/questions';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const usualWindow = Dimensions.get('window');
const setTextSize = (fontScale: number) =>
  Dimensions.set({ window: { ...usualWindow, fontScale } });

beforeEach(() => setTextSize(1));

const button = (name: string | RegExp) => screen.queryByRole('button', { name });

async function openList(phone: Phone, url?: string) {
  await checkAccount(phone.context);
  await openSync(phone, url);
}

async function selected() {
  await expectPath(/^\/account\/sync$/);
  await waitFor(() => expect(screen.queryByRole('button', { name: /, Pilih$/ })).toBeNull());
}

const setWallet = (
  { context }: Phone,
  id: string,
  whole: number,
  day = '2026-12-01',
  name = 'Dompet kecil',
) =>
  changeWallet(context, {
    id,
    name,
    type: 'cash',
    shownOpeningBalance: rupiah(whole),
    openingDate: parseLocalDate(day),
  });

async function phonesWithWallet(count = 2) {
  const phones = await phonesWithRecord(team, 'Kopi', 20_000, count);
  const id = await phones.first.addWallet('Dompet kecil', 100_000, {
    openingDate: parseLocalDate('2026-12-01'),
  });
  await mustSync(...phones.phones);
  return { ...phones, id };
}

const OWN_CATEGORY = '6a1f2f0e-5c1d-4b7a-9e3f-1f6b7c8d9e01';
const coffee = (name: string) =>
  ({ id: OWN_CATEGORY, type: 'expense', name, icon: 'coffee' }) as const;

async function phonesWithCategory() {
  const phones = await phonesWithRecord(team, 'Kopi', 20_000);
  await addCategory(phones.first.context, coffee('Kopi kantor'), testNames);
  await mustSync(phones.first, phones.second);
  return phones;
}

async function phonesWithFavorite() {
  const phones = await phonesWithRecord(team, 'Kopi', 20_000);
  const id = '6a1f2f0e-5c1d-4b7a-9e3f-1f6b7c8d9e02';
  await addFavorite(phones.first.context, { id, type: 'expense', name: 'Kopi' });
  await mustSync(phones.first, phones.second);
  return { ...phones, favorite: id };
}

const favoritesOf = async ({ context }: Phone) =>
  (await listFavorites(context)).expense.map(({ name }) => name);

describe('two versions of a wallet', () => {
  it.each([150_000, 120_000])('SINK-5: select the opening balance %i', async (amount) => {
    const { first, second, id } = await phonesWithWallet();
    await setWallet(first, id, 150_000);
    await setWallet(second, id, 120_000);
    await mustSync(second, first, second);
    for (const phone of [first, second]) expect(await balanceOf(phone, id)).toBe(120_000);
    await openList(first, '/wallets');
    await waitFor(() =>
      screen.getByRole('button', { name: 'Perlu dipilih, Dompet kecil, Rp\u00a0120.000' }),
    );
    await screen.unmount();
    await first.spend(id, 'Roti', 20_000);
    await openList(first);
    await heading('1 data perlu dipilih');
    await press('Dompet kecil, Dompet, 2 saldo awal, Pilih');
    await heading('Mana yang benar?');
    await shows('Saldo awal dompet Dompet kecil diubah di dua HP saat tanpa internet.');
    screen.getByLabelText(/^HP ini, Dompet kecil, Rp\s150\.000, .*Belum dipakai$/);
    screen.getByLabelText(/^HP lain, Dompet kecil, Rp\s120\.000, .*Dipakai sekarang$/);
    const owner = amount === 150_000 ? 'HP ini' : 'HP lain';
    await press(new RegExp(`^Pakai Rp\\s${amount / 1_000}\\.000 dari ${owner}$`));
    await selected();
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await balanceOf(second, id)).toBe(amount - 20_000);
    expect(await second.names()).toContain('Roti');
  });

  it.each([150_000, 120_000, 130_000])('SINK-5: three versions, select %i', async (amount) => {
    const { first, second, third, phones, id } = await phonesWithWallet(3);
    await setWallet(first, id, 150_000);
    await setWallet(second, id, 120_000);
    await setWallet(third, id, 130_000);
    await mustSync(second, first, third, first, second);
    await openList(third);
    await press('Dompet kecil, Dompet, 3 saldo awal, Pilih');
    await heading('Mana yang benar?');
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    const text = `Rp\\s${amount / 1_000}\\.000`;
    await choose(new RegExp(`^${text}, `));
    await press(new RegExp(`^Pakai ${text}$`));
    await selected();
    await mustSync(third, first, second);
    await expectNoQuestion(...phones);
    await expectEqual(...phones);
    expect(await balanceOf(first, id)).toBe(amount);
  });

  it('SINK-5: the page shows each stored balance date, other pages the used date', async () => {
    const { first, second, id } = await phonesWithWallet();
    await setWallet(first, id, 100_000, '2026-12-20');
    await setWallet(second, id, 100_000, '2026-12-02');
    await second.spend(id, 'Roti', 20_000, { date: parseLocalDate('2026-12-19') });
    await mustSync(second, first, second);
    await openList(first);
    await press('Dompet kecil, Dompet, 2 versi, Pilih');
    await heading('Mana yang benar?');
    screen.getByLabelText(/^HP ini, Tanggal saldo, 20 Des, /);
    screen.getByLabelText(/^HP lain, Tanggal saldo, 2 Des, /);
    await press('Pakai versi dari HP ini');
    await selected();
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    expect(await second.unsent()).toBe(0);
    expect(await balanceOf(second, id)).toBe(80_000);
    await screen.unmount();
    await openList(first, `/wallets/${id}`);
    await shows(/19 Des/);
    expect(screen.queryByText(/20 Des/)).toBeNull();
  });

  it('SINK-5: a wallet and a record wait, and the wallet is not a "catatan"', async () => {
    const { first, second, id, wallet } = await phonesWithRecord(team, 'Kopi', 20_000);
    const rename = ({ context }: Phone, name: string) =>
      changeWallet(context, {
        id: wallet,
        name,
        type: 'cash',
        shownOpeningBalance: rupiah(100_000),
        openingDate: parseLocalDate('2026-12-01'),
      });
    await first.change(id, 25_000);
    await second.change(id, 30_000);
    await rename(first, 'Tunai kecil');
    await rename(second, 'Tunai besar');
    await mustSync(second, first, second);
    await openList(first);
    await heading('2 data perlu dipilih');
    expect(screen.queryByText(/2 catatan/)).toBeNull();
    expect(button('Kopi, Catatan, 2 nominal, Pilih')).toBeOnTheScreen();
    expect(button('Tunai besar, Dompet, 2 nama, Pilih')).toBeOnTheScreen();
  });

  it('SINK-7: the page uses the second name of a wallet', async () => {
    const { first, second } = await phonesWithRecord(team, 'Kopi', 20_000);
    for (const phone of [first, second]) await phone.addWallet('Dompet kecil', 100_000);
    await mustSync(first, second, first);
    const row = await first.context.database.first<{ id: string }>(
      "SELECT id FROM wallets WHERE shown_name = 'Dompet kecil (2)'",
    );
    const id = row?.id ?? '';
    await setWallet(first, id, 150_000, undefined, 'Dompet kecil (2)');
    await setWallet(second, id, 120_000, undefined, 'Dompet kecil (2)');
    await mustSync(second, first, second);
    await openList(first);
    await press('Dompet kecil (2), Dompet, 2 saldo awal, Pilih');
    await shows('Saldo awal dompet Dompet kecil (2) diubah di dua HP saat tanpa internet.');
    screen.getByLabelText(/^HP lain, Dompet kecil \(2\), Rp\s120\.000/);
    await press(/^Pakai Rp\s150\.000/);
    await selected();
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
  });
});

describe('two versions of a category', () => {
  it.each(['Kopi kerja', 'Ngopi'])('SINK-5: select the name %s', async (name) => {
    const { first, second, wallet } = await phonesWithCategory();
    await first.spend(wallet, 'Es kopi', 5_000, { categoryId: OWN_CATEGORY });
    await mustSync(first, second);
    await changeCategory(first.context, coffee('Kopi kerja'), testNames);
    await changeCategory(second.context, coffee('Ngopi'), testNames);
    await mustSync(second, first, second);
    await openList(first, '/categories');
    await waitFor(() => screen.getByRole('button', { name: /^Ngopi, .*Perlu dipilih/ }));
    await screen.unmount();
    await openList(first);
    await press('Ngopi, Kategori, 2 nama, Pilih');
    await shows(
      'Nama kategori Ngopi diubah di dua HP saat tanpa internet. Catatannya tetap di kategori ini.',
    );
    await shows('Sampai kamu memilih, semua HP memakai nama Ngopi.');
    await press(`Pakai ${name} dari ${name === 'Ngopi' ? 'HP lain' : 'HP ini'}`);
    await selected();
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await second.names('categories WHERE built_in_key IS NULL')).toEqual([name]);
    expect(await second.count(`records WHERE category_id = '${OWN_CATEGORY}'`)).toBe(1);
  });

  it.each([
    ['Pakai nama Kopi kerja', 'Kopi kerja', 0],
    ['Simpan di arsip', 'Kopi kantor', 1],
  ])('SINK-5: a new name against the archive, "%s"', async (choice, name, archived) => {
    const { first, second } = await phonesWithCategory();
    await changeCategory(first.context, coffee('Kopi kerja'), testNames);
    await archiveCategory(second.context, OWN_CATEGORY);
    await mustSync(second, first, second);
    await openList(first);
    await press(/^Kopi kantor, Kategori, diubah dan diarsipkan, Pilih$/);
    await shows(/diganti namanya di HP ini dan diarsipkan di HP lain saat tanpa internet\.$/);
    await press(choice);
    await selected();
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await second.names('categories WHERE built_in_key IS NULL')).toEqual([name]);
    const rows = 'categories WHERE built_in_key IS NULL AND archived_at IS NOT NULL';
    expect(await second.count(rows)).toBe(archived);
  });
});

describe('two versions of a favorite', () => {
  it.each(['Kopi susu', 'Kopi hitam'])('SINK-5: select the name %s', async (name) => {
    const { first, second, favorite } = await phonesWithFavorite();
    await renameFavorite(first.context, { id: favorite, name: 'Kopi susu' });
    await renameFavorite(second.context, { id: favorite, name: 'Kopi hitam' });
    await mustSync(second, first, second);
    await openList(first, '/favorites/expense');
    await waitFor(() => screen.getByRole('button', { name: 'Kopi hitam, Perlu dipilih' }));
    await press('Pilih versi Kopi hitam');
    await press(`Pakai ${name} dari ${name === 'Kopi susu' ? 'HP ini' : 'HP lain'}`);
    await expectPath(/^\/favorites/);
    await waitFor(() => screen.getByRole('button', { name }));
    await mustSync(first, second, first);
    await expectNoQuestion(first, second);
    await expectEqual(first, second);
    expect(await favoritesOf(second)).toEqual([name]);
    expect(await second.names()).toEqual(['Gula', 'Kopi']);
  });

  it.each([
    ['Pertahankan Kopi susu', ['Kopi susu']],
    ['Hapus di semua HP', []],
  ])('SINK-6: a deleted and changed favorite, "%s"', async (choice, names) => {
    const { first, second, favorite } = await phonesWithFavorite();
    await renameFavorite(first.context, { id: favorite, name: 'Kopi susu' });
    await deleteFavorite(second.context, favorite);
    await mustSync(second, first, second);
    for (const phone of [first, second]) expect(await favoritesOf(phone)).toEqual(['Kopi susu']);
    await openList(second);
    await press('Kopi susu, Favorit, diubah dan dihapus, Pilih');
    await heading('Pertahankan Kopi susu?');
    await shows('Favorit dihapus');
    await shows('Favorit Kopi susu dihapus di HP ini, tetapi namanya diganti di HP lain.');
    await press(choice);
    await selected();
    await mustSync(second, first, second);
    await expectNoQuestion(first, second);
    for (const phone of [first, second]) expect(await favoritesOf(phone)).toEqual(names);
    expect(await first.names()).toEqual(['Gula', 'Kopi']);
  });

  it('SINK-5: the use of a favorite does not ask', async () => {
    const { first, second, favorite } = await phonesWithFavorite();
    await selectFavorite(first.context, favorite);
    second.context.setNow('2026-12-22T09:00:00+07:00');
    await selectFavorite(second.context, favorite);
    await mustSync(second, first, second);
    await expectEqual(first, second);
    await openList(first);
    await heading('Semua sudah tersinkron');
  });
});
