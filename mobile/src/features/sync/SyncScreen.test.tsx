import {
  heading,
  openSync,
  pairWithWallet,
  press,
  screen,
  shows,
  signUp,
  soon,
  waitFor,
} from '@/test/syncPages';
import { openAgain, setInternet } from '@/test/signals';
import { onServer, walletOf } from '@/test/sync/changesOnServer';
import { createPhone, mustSync, replaceCode, idOf, startTeam } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const pair = () => pairWithWallet(team);

it('SINK-8: tells that all is synced, and "Sinkronkan sekarang" keeps it true', async () => {
  const { first } = await pair();
  await openSync(first);
  await heading('Semua sudah tersinkron');
  expect(screen.getByLabelText(/^Terakhir tersinkron, /)).toBeOnTheScreen();
  expect(screen.getByLabelText('Belum terkirim, Tidak ada')).toBeOnTheScreen();
  await press('Sinkronkan sekarang');
  await heading('Semua sudah tersinkron');
});

it('SINK-8: without internet the changes wait and it is not an error', async () => {
  const { first } = await pair();
  await first.addWallet('Amplop', 75_000);
  team.network.goOffline();
  await openSync(first, undefined, false);
  await heading('Catatanmu aman di HP ini');
  expect(screen.getByLabelText('Belum terkirim, 1 perubahan')).toBeOnTheScreen();
  await press('Sinkronkan sekarang');
  await heading('Catatanmu aman di HP ini');
  expect(screen.queryByRole('alert')).toBeNull();
  team.network.goOnline();
  await setInternet(true);
  await heading('Semua sudah tersinkron');
});

it.each([
  ['Server belum terhubung', 502, '<html></html>'],
  ['Server sedang sibuk', 503, '{"code":"server_busy"}'],
  ['Server menolak pengiriman', 400, '{"code":"body_not_correct"}'],
])('SINK-8, UMUM-3: %s is not "tanpa internet"', async (title, status, text) => {
  const { first } = await pair();
  await first.addWallet('Amplop', 75_000);
  team.network.on('', async () => ({ status, text }), Infinity);
  await openSync(first);
  await heading(title);
  expect(screen.getByLabelText('Belum terkirim, 1 perubahan')).toBeOnTheScreen();
});

it('SINK-23: a removed phone keeps its records and tells it', async () => {
  const { first, second } = await pair();
  await replaceCode(first, await idOf(second));
  await openSync(second);
  await heading('HP ini sudah dilepas');
  expect(await second.names('wallets')).toContain('Rekening Utama');
  await screen.unmount();
  team.network.goOffline();
  await openSync(second, undefined, false);
  await heading('HP ini sudah dilepas');
  await press('Masuk lagi');
  await heading('Selamat datang lagi');
});

it('SINK-8: missing changes name the other phone and go away when they arrive', async () => {
  const { first, second } = await pair();
  const wallet = await walletOf(second);
  await second.spend(wallet, 'Kopi', 20_000);
  const lost = await second.spend(wallet, 'Bensin', 50_000);
  await second.spend(wallet, 'Parkir', 3_000);
  await mustSync(second);
  const { row } = await onServer(second, lost);
  await team.server.change(`DELETE FROM changes WHERE change_id = ${row}`);
  await openSync(first);
  await heading('Sebagian belum diterima');
  await shows(/^Ada perubahan dari HP B yang belum sampai/);
  await mustSync(second);
  await openAgain();
  await heading('Semua sudah tersinkron');
});

it('SINK-8: before the consent without internet it tells that the account was not checked', async () => {
  const phone = await createPhone('HP A');
  await phone.addWallet('Tunai', 100_000);
  await signUp(team, phone);
  team.network.goOffline();
  await openSync(phone, undefined, false);
  await heading('Akun belum bisa diperiksa');
  await shows(/^HP ini sedang tanpa internet/);
  team.network.goOnline();
  await setInternet(true);
  await press('Coba lagi');
  await heading('Aktifkan sinkronisasi?');
});

it.each([true, false])(
  'SINK-10: a stop on another phone is told, internet %s',
  async (isOnline) => {
    const { first, second } = await pair();
    const { checkPassword } = jest.requireActual('@/data/sync/listSteps');
    const { stopSync } = jest.requireActual('@/data/sync/signOut');
    const step = { password: 'hujan sore di taman kota', purpose: 'delete_copy' };
    await stopSync(first.context, await checkPassword(first.context, step));
    await second.sync();
    if (!isOnline) team.network.goOffline();
    await openSync(second, undefined, isOnline);
    await heading(isOnline ? 'Sinkronisasi dihentikan' : 'Sinkronisasi berubah di HP lain');
    await waitFor(async () => expect(await second.names('wallets')).toHaveLength(1), soon);
  },
);

it('UMUM-3: "Pengaturan" tells the true state of the sync', async () => {
  const { first } = await pair();
  await openSync(first, '/settings');
  await press(/@example\.com, Sinkronisasi aktif$/);
  await heading('Semua sudah tersinkron');
  await screen.unmount();
  const alone = await createPhone('HP C');
  await alone.addWallet('Tunai', 1_000);
  await signUp(team, alone);
  await openSync(alone, '/settings');
  await press(/@example\.com, Sinkronisasi belum aktif$/);
  await heading('Aktifkan sinkronisasi?');
});

it('UMUM-3: without internet "Pengaturan" keeps the true state', async () => {
  const { first } = await pair();
  team.network.goOffline();
  await openSync(first, '/settings', false);
  await waitFor(() => screen.getByRole('button', { name: /Sinkronisasi aktif$/ }));
  await screen.unmount();
  await mustSyncOnline();
  const guest = await createPhone('HP D');
  await guest.addWallet('Tunai', 1_000);
  await openSync(guest, '/settings');
  await press('Belum ada akun, Data hanya ada di HP ini');
  await heading('Selamat datang lagi');

  async function mustSyncOnline() {
    team.network.goOnline();
    await mustSync(first);
  }
});
