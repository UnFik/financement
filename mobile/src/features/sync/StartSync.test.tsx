import { randomUUID } from 'node:crypto';
import { payBillDue } from '@/data/bills/payments';
import { getStartDay, saveStartDay } from '@/data/budgets/startDay';
import { todayOf } from '@/data/context';
import { saveRefund } from '@/data/records/refunds';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  heading,
  openSync,
  press,
  readCode,
  signUp,
  screen,
  shows,
  soon,
  typeGroups,
  waitFor,
} from '@/test/syncPages';
import { addBill, addRoutine, billIds, electricity } from '@/test/sync/bills';
import { setInternet } from '@/test/signals';
import { limitsOf, setLimit } from '@/test/sync/budgets';
import { createPhone, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

async function phoneWithAccount() {
  const phone = await createPhone('HP A');
  const wallet = await phone.addWallet('Rekening Utama', 500_000);
  await phone.spend(wallet, 'Kopi Anggrek', 20_000);
  await phone.spend(wallet, 'Bensin', 30_000);
  await signUp(team, phone);
  return phone;
}

async function phoneWithBudgets() {
  const phone = await createPhone('HP A');
  const wallet = await phone.addWallet('Rekening Utama', 2_000_000);
  const food = phone.fixtures.category('food');
  const expense = await phone.spend(wallet, 'Belanja Mingguan', 100_000, { categoryId: food });
  for (let index = 1; index < 40; index += 1) await phone.spend(wallet, `Kopi ${index}`, 10_000);
  await setLimit(phone, 'food', 2_500_000);
  await saveStartDay(phone.context, 25);
  await saveRefund(phone.context, {
    id: randomUUID(),
    expenseId: expense,
    categoryId: null,
    amount: rupiah(40_000),
    date: todayOf(phone.context),
  });
  await signUp(team, phone);
  return phone;
}

async function phoneWithBills() {
  const phone = await createPhone('HP A');
  phone.context.setNow('2026-12-01');
  const walletId = await phone.addWallet('Rekening Utama', 2_000_000, {
    type: 'bank',
    openingDate: parseLocalDate('2026-10-01'),
  });
  await addBill(phone, electricity);
  await addRoutine(phone, walletId);
  await signUp(team, phone);
  return { ...phone, walletId };
}

const sentCount = () =>
  team.network.routes().filter((route) => !/^GET \/v1\/(account|copy)/.test(route)).length;

async function openConsent(phone: Phone) {
  await openSync(phone);
  await heading('Aktifkan sinkronisasi?');
}

it('PRIV-7: the consent lists all that the server sees', async () => {
  await openConsent(await phoneWithAccount());
  for (const text of [
    /^Email, serta kapan akun dibuat dan dipakai/,
    /^Waktu dan ukuran setiap kiriman, serta jumlah perubahannya/,
    /^Nomor acak tetap untuk setiap data/,
    /^Jumlah HP, dan kapan HP ditambah atau dilepas/,
    /^Kapan data dihapus permanen/,
    /^Kapan kunci atau kode pemulihan diganti/,
    /siapa berbagi dengan siapa/,
    /^Nominal, nama, kategori, dompet, tanggal, isi catatan tambahan, batas anggaran/,
    /^Foto struk yang dibaca AI tidak memakai kunci ini/,
    /paling lama 30 hari/,
  ]) {
    expect(screen.getByText(text)).toBeOnTheScreen();
  }
  expect(
    screen.getByLabelText(
      'Yang dikirim, 2 catatan dan saldonya, batas anggaran, awal bulan, dana kembali, tagihan, dan transaksi rutin',
    ),
  ).toBeOnTheScreen();
});

it('PRIV-7, sync-consent "Read the consent": names the limits, the start day and the refunds', async () => {
  await openConsent(await phoneWithBudgets());
  expect(
    screen.getByLabelText(
      'Yang dikirim, 40 catatan dan saldonya, batas anggaran, awal bulan, dana kembali, tagihan, dan transaksi rutin',
    ),
  ).toBeOnTheScreen();
  expect(
    screen.getByText(
      'Nominal, nama, kategori, dompet, tanggal, isi catatan tambahan, batas anggaran, awal bulan, dana kembali, tagihan, pembayaran, dan transaksi rutin',
    ),
  ).toBeOnTheScreen();
  expect(
    screen.getByText(
      'Apakah akun ini memakai anggaran, dana kembali, tagihan, atau transaksi rutin, serta jumlah perubahannya, bukan isinya',
    ),
  ).toBeOnTheScreen();
});

it('PRIV-7, sync-consent "Refuse the consent": sends nothing, and the budgets work on the phone', async () => {
  const phone = await phoneWithBudgets();
  const before = sentCount();
  await openConsent(phone);
  await press('Tetap di HP ini');
  await waitFor(() => expect(screen).toHavePathname('/'));
  expect(sentCount()).toBe(before);
  expect(await phone.state()).toBeNull();
  expect(await limitsOf(phone)).toEqual({ food: 2_500_000 });
  expect(await getStartDay(phone.context)).toBe(25);
  expect(await phone.count('refunds WHERE deleted_at IS NULL')).toBe(1);
});

it('add-bills sync-consent "Read the consent": names the bills and the regular records', async () => {
  const phone = await phoneWithBills();
  await openConsent(phone);
  expect(
    screen.getByLabelText(/^Yang dikirim, .*, tagihan, dan transaksi rutin$/),
  ).toBeOnTheScreen();
  expect(screen.getByText(/tagihan, pembayaran, dan transaksi rutin$/)).toBeOnTheScreen();
  expect(
    screen.getByText(/tagihan, atau transaksi rutin, serta jumlah perubahannya, bukan isinya$/),
  ).toBeOnTheScreen();
});

it('add-bills sync-consent "Refuse the consent": sends no bill, and the bills work', async () => {
  const phone = await phoneWithBills();
  const before = sentCount();
  await openConsent(phone);
  await press('Tetap di HP ini');
  await waitFor(() => expect(screen).toHavePathname('/'));
  await payBillDue(phone.context, {
    billId: billIds.electricity,
    key: '2026-12' as MonthKey,
    walletId: phone.walletId,
    cardWalletId: null,
    amount: rupiah(485_000),
    total: null,
    recordId: randomUUID(),
  });
  expect(sentCount()).toBe(before);
  expect(await phone.state()).toBeNull();
  expect(await phone.count('bills')).toBe(1);
  expect(await phone.count('bill_payments')).toBe(1);
  expect(await phone.count('routines')).toBe(1);
});

it('SINK-2, SINK-15: sends nothing before the consent and the typed part', async () => {
  const phone = await phoneWithAccount();
  const before = sentCount();
  await openConsent(phone);
  await press('Izinkan dan sinkronkan');
  const code = await readCode();
  await typeGroups(code, () => 'ZZZZ ZZZZ');
  await press('Nyalakan sinkronisasi');
  await shows(/^Belum cocok\. Periksa kelompok/);
  expect(sentCount()).toBe(before);
  expect(await phone.state()).not.toBe('active');
  await press('Lihat kode lagi');
  expect(await readCode()).toBe(code);
  await typeGroups(code, (text) => text.toLowerCase());
  await press('Nyalakan sinkronisasi');
  await heading('Semua sudah tersinkron');
  expect(await phone.unsent()).toBe(0);
  await press('Kembali');
  await waitFor(() => expect(screen).toHavePathname('/'));
});

it('SINK-2: a refusal keeps the account and sends nothing', async () => {
  const phone = await phoneWithAccount();
  const before = sentCount();
  await openConsent(phone);
  await press('Tetap di HP ini');
  await waitFor(() => expect(screen).toHavePathname('/'));
  expect(sentCount()).toBe(before);
  expect(await phone.state()).toBeNull();
});

it('SINK-15: "Sinkronisasi" leads back to a code that was not stored', async () => {
  const phone = await phoneWithAccount();
  const before = sentCount();
  await openConsent(phone);
  await press('Izinkan dan sinkronkan');
  const code = await readCode();
  await press('Aku sudah menyimpannya');
  await heading(/^Ketik kelompok/);
  await press('Kembali');
  await readCode();
  await press('Kembali');
  await waitFor(() => expect(screen).toHavePathname('/'));
  await screen.unmount();
  await openSync(phone);
  await heading('Sinkronisasi belum menyala');
  expect(sentCount()).toBe(before);
  await press('Lanjutkan');
  const next = await readCode();
  expect(next.split(' ')).toHaveLength(code.split(' ').length);
  await typeGroups(next);
  await press('Nyalakan sinkronisasi');
  await heading('Semua sudah tersinkron');
});

it('SINK-15: records wait when the internet stops after the correct part', async () => {
  const phone = await phoneWithAccount();
  await openConsent(phone);
  await press('Izinkan dan sinkronkan');
  const code = await readCode();
  await setInternet(false);
  team.network.goOffline();
  await typeGroups(code);
  await press('Nyalakan sinkronisasi');
  await heading('2 catatan menunggu');
  await shows(/^Kode sudah cocok/);
  team.network.goOnline();
  await setInternet(true);
  await heading('Semua sudah tersinkron');
  await waitFor(async () => expect(await phone.unsent()).toBe(0), soon);
});
