import { configure, waitFor, within } from '@testing-library/react-native';
import { archiveCategory } from '@/data/categories/categoryRepository';
import { saveAdjustment } from '@/data/records/adjustment';
import * as recordRepository from '@/data/records/recordRepository';
import { getRecord, saveRecord } from '@/data/records/recordRepository';
import { getPeriodTotals } from '@/data/records/recordTotals';
import { getExpenseRefunds, listDeletedRefunds, saveRefund } from '@/data/records/refunds';
import { deleteRecord } from '@/data/records/trash';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate, type LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodOf } from '@/domain/period';
import type { BudgetFixtures } from '@/test/budgetFixtures';
import { renderRouter, screen, type RenderRouterResult } from 'expo-router/testing-library';
import { PageStack } from '@/components/PageStack';
import { BudgetsScreen } from '@/features/budgets/BudgetsScreen';
import { TrashScreen } from '@/features/trash/TrashScreen';
import { createWrapper } from '@/test/renderWithData';
import { choose, press, pressKeys } from '@/test/startApp';
import { createBudgetApp } from '@/test/startBudgets';
import { topPage } from '@/test/topPage';
import { ChangeRecordScreen } from '@/features/record-history/ChangeRecordScreen';
import { RecordDetailScreen } from '@/features/record-history/RecordDetailScreen';
import { RecordsScreen } from '@/features/record-history/RecordsScreen';
import { RefundDetailScreen } from '@/features/record-history/RefundDetailScreen';
import { RefundFormScreen } from '@/features/record-history/RefundFormScreen';

configure({ asyncUtilTimeout: 6_000 });

let fixtures: BudgetFixtures;
beforeEach(async () => {
  fixtures = await createBudgetApp();
});

const date = parseLocalDate;
const december = periodOf(date('2026-12-21'), 1);
const november = date('2026-11-01');
const text = (value: string) => value.replaceAll('Rp ', 'Rp\u00a0');
const find = (value: string) => screen.findByText(text(value));
const setDay = (day: string) => fixtures.data.setNow(`${day}T12:00:00+07:00`);

async function spendOn(
  id: string,
  whole: number,
  values: { date?: LocalDate; walletId?: string; categoryId?: string } = {},
) {
  await saveRecord(
    fixtures.data,
    fixtures.expense({
      id,
      name: id,
      amount: rupiah(whole),
      categoryId: fixtures.category('shopping'),
      ...values,
    }),
  );
}

const splitExpense = () =>
  saveRecord(
    fixtures.data,
    fixtures.expense({
      id: 'Dapur',
      name: 'Dapur',
      amount: rupiah(100_000),
      parts: [
        { categoryId: fixtures.category('food'), amount: rupiah(70_000) },
        { categoryId: fixtures.category('house'), amount: rupiah(30_000) },
      ],
    }),
  );

const refundOf = (
  expenseId: string,
  whole: number,
  values: { id?: string; categoryId?: string; date?: string } = {},
) =>
  saveRefund(fixtures.data, {
    id: values.id ?? `refund-${whole}`,
    expenseId,
    categoryId: values.categoryId ?? fixtures.category('shopping'),
    amount: rupiah(whole),
    date: date(values.date ?? '2026-12-21'),
  });

const refundsOf = async (id: string) => (await getExpenseRefunds(fixtures.data, id))?.refunds ?? [];
const balance = async (id = 'cash') => (await fixtures.balanceOf(id))!.amount / 100;

const pages = {
  _layout: PageStack,
  budgets: BudgetsScreen,
  trash: TrashScreen,
  'records/index': RecordsScreen,
  'records/[id]/index': RecordDetailScreen,
  'records/[id]/edit': ChangeRecordScreen,
  'records/[id]/refund': RefundFormScreen,
  'records/[id]/refunds/[refundId]': RefundDetailScreen,
};
let app: RenderRouterResult;
async function open(url: string) {
  app = await renderRouter(pages, { initialUrl: url, wrapper: createWrapper(fixtures.data) });
}
const expectPath = (path: RegExp) => waitFor(() => expect(app.getPathname()).toMatch(path));
async function openForm(id: string) {
  await open(`/records/${id}`);
  await press('Catat pengembalian dana');
  await expectPath(/\/refund$/);
}
async function typeAmount(...keys: string[]) {
  await press(/^Jumlah yang kembali, /);
  for (let digit = 0; digit < 9; digit += 1) await press('Hapus angka');
  await pressKeys(...keys, 'Simpan');
}
const save = () => press('Simpan pengembalian dana');
const saveButton = (name = 'Simpan pengembalian dana') => screen.getByRole('button', { name });

describe('a new refund', () => {
  it('ANG-8: the example with the budget, the wallet and the detail', async () => {
    await fixtures.addWallet('Saku', 700_000);
    await fixtures.limit('shopping', 1_800_000);
    await spendOn('Lain', 1_248_000);
    await spendOn('Sepatu', 300_000, { walletId: 'Saku' });
    expect(await balance('Saku')).toBe(400_000);

    await openForm('Sepatu');
    await typeAmount('1', '0', '0', '000');
    await save();

    expect(await screen.findByText('Pengembalian dana dicatat')).toBeOnTheScreen();
    await expectPath(/^\/records\/Sepatu$/);
    expect(await balance('Saku')).toBe(500_000);
    expect(await fixtures.card('shopping')).toMatchObject({
      used: 1_448_000,
      left: 352_000,
      percentage: 80,
    });
    expect(screen.getByRole('header', { name: 'Dana yang kembali' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: /^Dana kembali, 21 Des.*\+Rp\s100\.000/ }),
    ).toBeOnTheScreen();
    expect(screen.getByText(text('Masih bisa kembali Rp 200.000.'))).toBeOnTheScreen();
    expect(await getRecord(fixtures.data, 'Sepatu')).toMatchObject({ amount: rupiah(300_000) });
  });

  it('ANG-8: only an expense has the entrance', async () => {
    await fixtures.addWallet('bank', 1_000_000, { type: 'bank' });
    await saveRecord(fixtures.data, fixtures.transfer({ fee: rupiah(2_500) }));
    await saveRecord(fixtures.data, fixtures.income({ walletId: 'cash' }));
    await saveAdjustment(fixtures.data, {
      id: 'adjustment',
      walletId: 'cash',
      shownRealBalance: rupiah(1),
    });

    await open('/records/transfer');
    for (const id of ['transfer', 'salary', 'adjustment']) {
      if (id !== 'transfer') await open(`/records/${id}`);
      expect(await screen.findByRole('header', { name: 'Detail transaksi' })).toBeOnTheScreen();
      await waitFor(() => expect(screen.getAllByRole('button').length).toBeGreaterThan(1));
      expect(screen.queryByRole('button', { name: 'Catat pengembalian dana' })).toBeNull();
      await screen.unmount();
    }
  });

  it('ANG-8: a refund to a credit card', async () => {
    await fixtures.addWallet('Kartu', 300_000, { type: 'credit_card' });
    await spendOn('Tiket', 200_000, {
      walletId: 'Kartu',
      categoryId: fixtures.category('entertainment'),
    });
    await openForm('Tiket');
    await typeAmount('2', '0', '0', '000');
    await save();

    expect(await find('Semua dana belanja ini sudah kembali.')).toBeOnTheScreen();
    expect((await fixtures.wallet('Kartu'))?.balance).toEqual(rupiah(-300_000));
  });

  it('ANG-8: an archived wallet becomes active, with an archived category', async () => {
    await fixtures.addWallet('Lama', 50_000);
    await spendOn('Sepatu', 50_000, { walletId: 'Lama' });
    await archiveWallet(fixtures.data, 'Lama');
    await archiveCategory(fixtures.data, fixtures.category('shopping'));
    await openForm('Sepatu');
    await typeAmount('5', '0', '000');
    await save();

    expect(await screen.findByText('Dompet Lama aktif lagi')).toBeOnTheScreen();
    expect(await balance('Lama')).toBe(50_000);
    expect((await fixtures.wallet('Lama'))?.isArchived).toBe(false);
  });

  it('LAP-7: a refund is not income and makes "Keluar" smaller', async () => {
    await saveRecord(
      fixtures.data,
      fixtures.income({ walletId: 'cash', amount: rupiah(5_000_000) }),
    );
    await spendOn('Sepatu', 800_000);
    await openForm('Sepatu');
    await typeAmount('1', '0', '0', '000');
    await save();
    await screen.findByText('Pengembalian dana dicatat');

    expect(await getPeriodTotals(fixtures.data, december)).toMatchObject({
      moneyIn: rupiah(5_000_000),
      moneyOut: rupiah(700_000),
    });
  });

  it('TGL-1: the date is from the date of the expense to today', async () => {
    setDay('2026-12-05');
    await spendOn('Sepatu', 100_000, { date: date('2026-11-20') });
    await openForm('Sepatu');
    await press(/^Tanggal dana kembali, /);
    await press('Bulan sebelumnya');

    expect(screen.getByRole('button', { name: /, 19 Nov 2026/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /, 20 Nov 2026/ })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Bulan sebelumnya' })).toBeNull();
    await press('Bulan berikutnya');
    expect(screen.getByRole('button', { name: /, 6 Des 2026/ })).toBeDisabled();
  });

  it('LAP-7: a refund counts in the month of its date', async () => {
    setDay('2026-11-20');
    await fixtures.limit('shopping', 1_000_000, november);
    setDay('2026-12-05');
    await fixtures.limit('shopping', 1_000_000);
    await spendOn('Sepatu', 600_000, { date: date('2026-11-20') });
    await spendOn('Tas', 500_000, { date: date('2026-12-02') });
    await openForm('Sepatu');
    await typeAmount('2', '0', '0', '000');
    await save();
    await screen.findByText('Pengembalian dana dicatat');

    expect(await fixtures.card('shopping')).toMatchObject({ used: 300_000, percentage: 30 });
    expect(await fixtures.card('shopping', november)).toMatchObject({
      used: 600_000,
      percentage: 60,
    });
  });

  it('ANG-8: two refunds are not more than the expense', async () => {
    await spendOn('Sepatu', 300_000);
    await refundOf('Sepatu', 100_000);
    await openForm('Sepatu');
    await typeAmount('2', '0', '0', '0', '0', '1');

    expect(
      await screen.findAllByText(text('Paling banyak Rp 200.000. Rp 100.000 sudah kembali.')),
    ).not.toHaveLength(0);
    expect(saveButton()).toBeDisabled();

    await typeAmount('2', '0', '0', '000');
    await save();
    expect(await find('Semua dana belanja ini sudah kembali.')).toBeOnTheScreen();
    expect(await refundsOf('Sepatu')).toHaveLength(2);
  });

  it('ANG-8: the form closes after a full refund when the pages read slowly', async () => {
    await spendOn('Sepatu', 300_000);
    await openForm('Sepatu');
    await typeAmount('3', '0', '0', '000');
    const read = recordRepository.getRecord;
    const slow = jest.spyOn(recordRepository, 'getRecord').mockImplementation(async (...input) => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return read(...input);
    });
    await save();

    expect(await screen.findByText('Pengembalian dana dicatat')).toBeOnTheScreen();
    await expectPath(/^\/records\/Sepatu$/);
    slow.mockRestore();
  });

  it('ANG-8: a direct open of a fully refunded expense tells that all is back', async () => {
    await spendOn('Sepatu', 300_000);
    await refundOf('Sepatu', 300_000);
    await open('/records/Sepatu/refund');

    expect(await find('Semua dana belanja ini sudah kembali.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Simpan pengembalian dana' })).toBeNull();
  });

  it('ANG-8: nothing is left', async () => {
    await spendOn('Sepatu', 300_000);
    await refundOf('Sepatu', 300_000);
    await open('/records/Sepatu');

    expect(await find('Semua dana belanja ini sudah kembali.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Catat pengembalian dana' })).toBeNull();
  });

  it('R-4.1: a refund for one part of a split', async () => {
    await splitExpense();
    await openForm('Dapur');
    await choose(/^Rumah/);
    await press('Lanjut');
    await typeAmount('4', '0', '000');
    expect(
      await screen.findAllByText(text('Paling banyak Rp 30.000 untuk Rumah.')),
    ).not.toHaveLength(0);
    expect(saveButton()).toBeDisabled();

    await typeAmount('2', '0', '000');
    await save();
    await screen.findByText('Pengembalian dana dicatat');
    expect(await refundsOf('Dapur')).toMatchObject([
      { amount: rupiah(20_000), category: { builtInKey: 'house' } },
    ]);
    expect(await fixtures.card('house')).toBeNull();
    expect(await balance()).toBe(9_920_000);
  });
});

describe('the rows of "Transaksi"', () => {
  it('owner decision 64: a row with a plus sign, the day counts only expenses', async () => {
    await spendOn('Tas', 50_000);
    await spendOn('Sepatu', 100_000, { date: date('2026-12-20') });
    await refundOf('Sepatu', 100_000);
    await open('/records');

    expect(
      await screen.findByRole('button', { name: /^Sepatu, Dana kembali · Tunai, \+Rp\s100\.000/ }),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Hari ini, −Rp\s50\.000/)).toBeOnTheScreen();
    await press(/^Sepatu, Dana kembali · Tunai/);
    await expectPath(/^\/records\/Sepatu\/refunds\/refund-100000$/);
  });

  it('LAP-7: the total of a category filter includes the refund', async () => {
    const categoryId = fixtures.category('entertainment');
    await spendOn('Konser', 800_000, { categoryId });
    await refundOf('Konser', 100_000, { categoryId });
    await open('/records');
    await press(/^Kategori/);
    await choose(/^Hiburan/);

    expect(await screen.findByText('2 transaksi')).toBeOnTheScreen();
    expect(screen.getAllByText(text('−Rp 700.000'))).not.toHaveLength(0);
  });
});

describe('the change of an expense with a refund', () => {
  async function openChange(id: string) {
    await open(`/records/${id}`);
    await press('Ubah transaksi');
    await expectPath(/\/edit$/);
    await screen.findByRole('button', { name: 'Simpan perubahan' });
  }
  async function newAmount(label: RegExp, ...keys: string[]) {
    await press(label);
    for (let digit = 0; digit < 9; digit += 1) await press('Hapus angka');
    await pressKeys(...keys, 'Simpan');
  }

  it('ANG-8: the amount is not less than the refunds', async () => {
    await spendOn('Sepatu', 300_000);
    await refundOf('Sepatu', 100_000);
    await openChange('Sepatu');
    await newAmount(/^Nominal, /, '9', '0', '000');

    expect(
      await find('Rp 100.000 sudah kembali. Isi paling sedikit Rp 100.000.'),
    ).toBeOnTheScreen();
    expect(saveButton('Simpan perubahan')).toBeDisabled();
  });

  it('ANG-6: a new category moves the refund too', async () => {
    await spendOn('Sepatu', 300_000);
    await spendOn('Lain', 300_000);
    await spendOn('Film', 50_000, { categoryId: fixtures.category('entertainment') });
    await refundOf('Sepatu', 100_000);
    await fixtures.limit('shopping', 1_000_000);
    await fixtures.limit('entertainment', 1_000_000);
    await openChange('Sepatu');
    await press('Kategori, Belanja Harian');
    await choose(/^Hiburan/);
    await press('Simpan perubahan');
    await expectPath(/^\/records\/Sepatu$/);

    expect(await fixtures.card('shopping')).toMatchObject({ used: 300_000 });
    expect(await fixtures.card('entertainment')).toMatchObject({ used: 250_000 });
  });

  it('TGL-1: the date is not after the date of a refund', async () => {
    await spendOn('Sepatu', 300_000, { date: date('2026-12-10') });
    await refundOf('Sepatu', 100_000, { date: '2026-12-12' });
    await openChange('Sepatu');
    await press(/^Tanggal, /);
    await press(/, 13 Des 2026/);
    await press(/^Pakai /);

    expect(await find('Dana kembali 12 Des. Pilih paling lambat 12 Des.')).toBeOnTheScreen();
    expect(saveButton('Simpan perubahan')).toBeDisabled();
  });

  it('R-4.2: a part with a refund is not smaller, removed or in a new category', async () => {
    await splitExpense();
    await refundOf('Dapur', 20_000, { categoryId: fixtures.category('house') });
    await openChange('Dapur');
    await press('Kategori, Dibagi 2 kategori');
    await press(/^Bagi ke beberapa kategori/);

    await press('Hapus Rumah');
    expect(
      await find('Rumah tidak bisa dihapus. Rp 20.000 sudah kembali untuk Rumah.'),
    ).toBeOnTheScreen();
    await press('Rumah, Ganti kategori');
    await choose(/^Hiburan/);
    expect(
      await find('Kategori Rumah tidak bisa diganti. Rp 20.000 sudah kembali untuk Rumah.'),
    ).toBeOnTheScreen();

    await newAmount(/^Nominal Rumah, /, '1', '0', '000');
    expect(
      await find('Rp 20.000 sudah kembali untuk Rumah. Isi paling sedikit Rp 20.000.'),
    ).toBeOnTheScreen();
  });

  it('R-4.2: a split keeps the refunded category large enough', async () => {
    await spendOn('Sepatu', 100_000);
    await refundOf('Sepatu', 40_000);
    await openChange('Sepatu');
    await press('Kategori, Belanja Harian');
    await press(/^Bagi ke beberapa kategori/);
    await press('Tambah kategori');
    await choose(/^Rumah/);
    await pressKeys('7', '0', '000', 'Simpan');
    await newAmount(/^Nominal Belanja Harian, /, '3', '0', '000');

    expect(
      await find('Rp 40.000 sudah kembali untuk Belanja Harian. Isi paling sedikit Rp 40.000.'),
    ).toBeOnTheScreen();
    expect(within(topPage()).getByRole('button', { name: 'Simpan' })).toBeDisabled();

    await newAmount(/^Nominal Belanja Harian, /, '4', '0', '000');
    await newAmount(/^Nominal Rumah, /, '6', '0', '000');
    await press('Simpan');
    await press('Simpan perubahan');
    await expectPath(/^\/records\/Sepatu$/);
    expect(await getRecord(fixtures.data, 'Sepatu')).toMatchObject({ kind: 'split' });
    expect(await refundsOf('Sepatu')).toMatchObject([{ category: { builtInKey: 'shopping' } }]);
  });
});

describe('a saved refund', () => {
  beforeEach(async () => {
    await fixtures.addWallet('Saku', 700_000);
    await spendOn('Sepatu', 300_000, { walletId: 'Saku' });
  });

  it('CAT-6: changes the amount', async () => {
    await refundOf('Sepatu', 100_000);
    await open('/records/Sepatu');
    await press(/^Dana kembali, /);
    await press('Ubah pengembalian dana');
    await typeAmount('1', '5', '0', '000');
    await press('Simpan perubahan');

    await expectPath(/refunds\/refund-100000$/);
    await waitFor(async () => expect(await balance('Saku')).toBe(550_000));
    expect((await screen.findAllByText(text('+Rp 150.000'))).length).toBeGreaterThan(0);
  });

  it('CAT-6: deletes and restores', async () => {
    await fixtures.limit('shopping', 1_800_000);
    await refundOf('Sepatu', 100_000);
    await open('/records/Sepatu');
    await press(/^Dana kembali, /);
    await press('Hapus pengembalian dana');
    await press('Hapus');
    await expectPath(/^\/trash$/);
    expect(await balance('Saku')).toBe(400_000);
    expect(await fixtures.card('shopping')).toMatchObject({ used: 300_000 });

    await press('Pulihkan Sepatu');
    await expectPath(/^\/records$/);
    expect(await balance('Saku')).toBe(500_000);
    expect(await fixtures.card('shopping')).toMatchObject({ used: 200_000 });
  });

  it('owner decision 61: goes to the trash and comes back with its expense', async () => {
    await refundOf('Sepatu', 100_000);
    await open('/records/Sepatu');
    await press('Hapus transaksi');
    expect(
      await screen.findByText(/Dana kembali Rp\s100\.000 ikut masuk Tempat sampah\./),
    ).toBeOnTheScreen();
    await press('Hapus');
    await waitFor(async () => expect(await balance('Saku')).toBe(700_000));
    expect(await listDeletedRefunds(fixtures.data)).toEqual([]);

    await screen.unmount();
    await open('/trash');
    await press('Pulihkan Sepatu');
    await expectPath(/^\/records$/);
    expect(await balance('Saku')).toBe(500_000);
    expect(await refundsOf('Sepatu')).toHaveLength(1);
  });

  it('ANG-8: refuses a restore that is too much', async () => {
    await refundOf('Sepatu', 200_000, { id: 'first' });
    await open('/records/Sepatu/refunds/first');
    await press('Hapus pengembalian dana');
    await press('Hapus');
    await expectPath(/^\/trash$/);
    await refundOf('Sepatu', 150_000, { id: 'second' });

    await press('Pulihkan Sepatu');

    expect(
      await find('Belum dipulihkan. Untuk Sepatu, hanya Rp 150.000 yang masih bisa kembali.'),
    ).toBeOnTheScreen();
    expect(await refundsOf('Sepatu')).toMatchObject([{ id: 'second' }]);
  });
});

it('ANG-8: a deleted expense has no row for its refund', async () => {
  await spendOn('Sepatu', 100_000);
  await refundOf('Sepatu', 40_000);
  await deleteRecord(fixtures.data, 'Sepatu');
  await open('/trash');

  expect(await screen.findByRole('button', { name: 'Pulihkan Sepatu' })).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: /^Pulihkan / })).toHaveLength(1);
});

it('ANG-8: a budget card with only a refund', async () => {
  await fixtures.limit('shopping', 500_000);
  await spendOn('Sepatu', 200_000, { date: date('2026-11-20') });
  await openForm('Sepatu');
  await typeAmount('2', '0', '0', '000');
  await save();
  await screen.findByText('Pengembalian dana dicatat');

  await screen.unmount();
  await open('/budgets');
  expect(
    await screen.findByLabelText(/^Belanja Harian, (?=.*0%)(?=.*Rp\s200\.000 kembali).*/),
  ).toBeOnTheScreen();
  expect(await fixtures.card('shopping')).toMatchObject({ used: -200_000, left: 700_000 });

  await spendOn('Tas', 300_000);
  expect(await fixtures.card('shopping')).toMatchObject({
    used: 100_000,
    left: 400_000,
    percentage: 20,
  });
});
