import { expectPath } from '@/test/startApp';
import { heading, openSync, press, screen, shows, waitFor } from '@/test/syncPages';
import { changeRefund, deleteRefund, saveRefund } from '@/data/records/refunds';
import { checkAccount } from '@/data/server/accountRepository';
import { rupiah } from '@/domain/money';
import { resetWindow, setWindow } from '@/test/setWindow';
import { budgetPair, categoryOf, decisionsOf, syncInOrder } from '@/test/sync/budgets';
import { startTeam, mustSync, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const date = '2026-12-21' as never;

afterEach(resetWindow);

async function open(phone: Phone) {
  await checkAccount(phone.context);
  await openSync(phone);
}

async function refunded(name: string) {
  const { first, second, wallet } = await budgetPair(team);
  const expenseId = first.context.newId();
  const id = first.context.newId();
  const categoryId = categoryOf(first, 'fun');
  await first.spend(wallet, name, 200_000, { id: expenseId, categoryId, date });
  await saveRefund(first.context, {
    id,
    expenseId,
    categoryId,
    amount: rupiah(100_000),
    date,
  });
  await mustSync(first, second);
  return { first, second, id };
}

const change = (phone: Phone, id: string, amount: number) =>
  changeRefund(phone.context, { id, amount: rupiah(amount), date });

async function twoAmounts() {
  const { first, second, id } = await refunded('Sepatu');
  await change(first, id, 120_000);
  await change(second, id, 80_000);
  await syncInOrder(second, first);
  return first;
}

async function changedAndDeleted() {
  const { first, second, id } = await refunded('Tiket konser');
  await change(first, id, 120_000);
  await deleteRefund(second.context, id);
  await syncInOrder(second, first);
  return first;
}

const answered = async (phone: Phone) => {
  await expectPath(/^\/account\/sync$/);
  await waitFor(() => expect(screen.queryByRole('button', { name: /, Pilih$/ })).toBeNull(), {
    timeout: 8_000,
  });
  expect(await decisionsOf(phone)).toEqual([]);
};

it('SINK-6: two amounts of one refund', async () => {
  const first = await twoAmounts();

  await open(first);
  await press(/^Sepatu, Dana kembali, 2 jumlah, Pilih$/);
  await heading('Mana yang benar?');
  await shows(
    'Dana kembali untuk Sepatu, 21 Des. Sebelumnya Rp 100.000, lalu diubah di dua HP saat tanpa internet.',
  );
  await shows(/^Sampai kamu memilih, saldo dan anggaran memakai Rp (120|80)\.000\.$/);
  screen.getByRole('button', { name: 'Pakai Rp 80.000 dari HP lain' });
  await press('Pakai Rp 120.000 dari HP ini');
  await answered(first);
}, 30_000);

it('SINK-6: a refund changed here and deleted on the other phone', async () => {
  const first = await changedAndDeleted();

  await open(first);
  await press(/^Tiket konser, Dana kembali, diubah dan dihapus, Pilih$/);
  await heading('Pertahankan dananya?');
  await shows(
    'Dana kembali Rp 100.000 untuk Tiket konser diubah di HP ini dan dihapus di HP lain saat tanpa internet. Belanjanya tetap ada.',
  );
  await shows('Rp 120.000 tidak akan hilang sebelum kamu memilih.');
  screen.getByRole('button', { name: 'Hapus di semua HP' });
  await press('Pertahankan Rp 120.000');
  await answered(first);
}, 30_000);

it('AKSES-3: shows the two amounts as blocks with large text', async () => {
  const first = await twoAmounts();

  await setWindow({ width: 360, height: 640, fontScale: 2 });
  await open(first);
  await press(/^Sepatu, Dana kembali, 2 jumlah, Pilih$/);
  await shows(/^HP ini, diubah \d\d\.\d\d$/);
  await shows(/^HP lain, diubah \d\d\.\d\d$/);
  await shows(/^Rp 120\.000, (dipakai sekarang|belum dipakai)$/);
  screen.getByRole('button', { name: 'Pakai Rp 120.000 dari HP ini' });
  screen.getByRole('button', { name: 'Pakai Rp 80.000 dari HP lain' });
}, 30_000);

it('AKSES-3: shows the deleted refund as a block with large text', async () => {
  const first = await changedAndDeleted();

  await setWindow({ width: 360, height: 640, fontScale: 2 });
  await open(first);
  await press(/^Tiket konser, Dana kembali, diubah dan dihapus, Pilih$/);
  await shows('Rp 120.000, masih ada');
  await shows('Dihapus, belum dipakai');
  screen.getByRole('button', { name: 'Pertahankan Rp 120.000' });
  screen.getByRole('button', { name: 'Hapus di semua HP' });
}, 30_000);
