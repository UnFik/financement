import { act, configure, screen, within } from '@testing-library/react-native';
import { renderRouter, testRouter } from 'expo-router/testing-library';
import { saveRecord } from '@/data/records/recordRepository';
import { saveRefund } from '@/data/records/refunds';
import { deleteRecord } from '@/data/records/trash';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { PageStack } from '@/components/PageStack';
import { HomeScreen } from '@/features/home/HomeScreen';
import { RecordDetailScreen } from '@/features/record-history/RecordDetailScreen';
import { RecordsScreen } from '@/features/record-history/RecordsScreen';
import { RefundFormScreen } from '@/features/record-history/RefundFormScreen';
import { TrashScreen } from '@/features/trash/TrashScreen';
import type { BudgetFixtures } from '@/test/budgetFixtures';
import { createWrapper } from '@/test/renderWithData';
import { choose, press, pressKeys } from '@/test/startApp';
import { createBudgetApp } from '@/test/startBudgets';

configure({ asyncUtilTimeout: 6_000 });

let fixtures: BudgetFixtures;
beforeEach(async () => {
  fixtures = await createBudgetApp();
});

const text = (value: string) => value.replaceAll('Rp ', 'Rp\u00a0');
const find = (value: string) => screen.findByText(text(value));

async function spendWithRefund(name: string, day: string, spent: number, back: number) {
  await saveRecord(
    fixtures.data,
    fixtures.expense({
      id: name,
      name,
      amount: rupiah(spent),
      date: parseLocalDate(day),
      categoryId: fixtures.category('shopping'),
    }),
  );
  await saveRefund(fixtures.data, {
    id: `${name}-refund`,
    expenseId: name,
    categoryId: fixtures.category('shopping'),
    amount: rupiah(back),
    date: parseLocalDate('2026-12-21'),
  });
}

const pages = {
  _layout: PageStack,
  index: HomeScreen,
  trash: TrashScreen,
  'records/index': RecordsScreen,
  'records/[id]/index': RecordDetailScreen,
  'records/[id]/refund': RefundFormScreen,
};
const open = (url: string) =>
  renderRouter(pages, { initialUrl: url, wrapper: createWrapper(fixtures.data) });

it('46B: "Hari ini" of Beranda shows a refund and "Keluar Rp 0"', async () => {
  await spendWithRefund('Sepatu', '2026-11-30', 300_000, 200_000);
  await open('/');

  expect(await find('Sepatu')).toBeOnTheScreen();
  expect(await find('Dana kembali · Tunai')).toBeOnTheScreen();
  expect(await find('+Rp 200.000')).toBeOnTheScreen();
  expect(await find('Keluar Rp 0')).toBeOnTheScreen();
  expect(screen.queryByText('Belum ada transaksi hari ini')).toBeNull();
});

it('31E: a day with only a refund has the total Rp 0', async () => {
  await spendWithRefund('Tiket konser', '2026-12-19', 800_000, 100_000);
  await open('/records');

  const today = await screen.findByRole('header', { name: text('Hari ini, Rp 0') });
  expect(within(today).getByText(text('Rp 0'))).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: text('Sab, 19 Des, −Rp 800.000') })).toBeOnTheScreen();
});

it('31G: an expense deleted with its refund is one row of the trash', async () => {
  await spendWithRefund('Sepatu', '2026-12-21', 300_000, 100_000);
  await deleteRecord(fixtures.data, 'Sepatu');
  await open('/trash');

  expect(await find('Belanja dan dana kembali')).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: /^Pulihkan / })).toHaveLength(1);
  expect(screen.queryByText(text('Dana kembali · +Rp 100.000'))).toBeNull();
});

it('Android back on the amount of a split expense returns to the parts', async () => {
  await saveRecord(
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
  const app = await open('/records/Dapur');
  await press('Catat pengembalian dana');
  await choose(/^Rumah/);
  await press('Lanjut');
  await press(/^Jumlah yang kembali, /);
  await pressKeys('2', '0', '000', 'Simpan');

  await act(async () => testRouter.back());

  expect(await find('Untuk bagian mana?')).toBeOnTheScreen();
  expect(app.getPathname()).toBe('/records/Dapur/refund');

  await press('Lanjut');
  expect(
    await screen.findByRole('button', { name: text('Jumlah yang kembali, Rp 20.000') }),
  ).toBeOnTheScreen();

  await act(async () => testRouter.back());
  await act(async () => testRouter.back());
  expect(await find('Buang isian ini?')).toBeOnTheScreen();
});
