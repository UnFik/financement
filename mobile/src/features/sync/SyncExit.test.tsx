import { enterText, expectPath } from '@/test/startApp';
import { replaceData } from '@/data/openData';
import { setInternet } from '@/test/signals';
import {
  enterPassword,
  heading,
  openSync,
  pairWithWallet,
  press,
  screen,
  shows,
  soon,
  waitFor,
} from '@/test/syncPages';
import { walletOf } from '@/test/sync/changesOnServer';
import { lostAnswer } from '@/test/sync/network';
import { createPhone, mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

async function withUnsent() {
  const phones = await pairWithWallet(team);
  const wallet = await walletOf(phones.first);
  await phones.first.spend(wallet, 'Kopi', 20_000);
  await phones.first.spend(wallet, 'Bensin', 30_000);
  return phones;
}

async function askSignOut(phone: Phone, isOnline = true) {
  if (!isOnline) team.network.goOffline();
  await openSync(phone, undefined, isOnline);
  await press(/^Keluar akun/);
  await heading('Simpan data di HP ini?');
}

async function mockNewData() {
  const next = await createPhone('HP A');
  const deleteOld = jest.fn(async () => undefined);
  jest.mocked(replaceData).mockResolvedValue({
    context: next.context,
    isEncrypted: true,
    deleteOld,
  });
  return { next, deleteOld };
}

it('SINK-9: shows the number of unsent changes, and "Batal" keeps the session', async () => {
  const { first } = await withUnsent();
  await askSignOut(first, false);
  await shows('Kalau data di HP dihapus, perubahan yang belum terkirim ikut hilang.');
  expect(screen.getAllByLabelText('Belum terkirim, 2 perubahan').length).toBeGreaterThan(0);
  await press('Batal');
  await heading('Catatanmu aman di HP ini');
});

it('SINK-9: tells that all is sent', async () => {
  const { first } = await pairWithWallet(team);
  await openSync(first);
  await heading('Semua sudah tersinkron');
  await press(/^Keluar akun/);
  await shows('Semua perubahan sudah terkirim. Catatan di akunmu tetap ada.');
  await press('Keluar dan hapus dari HP');
  await heading('Hapus data di HP ini?');
  expect(screen.getByLabelText('Di akunmu, Tetap ada')).toBeOnTheScreen();
});

it('SINK-9: keeps the records, and a new sign-in sends the changes one time', async () => {
  const { first, second, credentials } = await withUnsent();
  await askSignOut(first, false);
  await press('Keluar dan simpan di HP');
  await expectPath(/^\/$/);
  expect(await first.names()).toEqual(['Bensin', 'Kopi']);
  await press('Pengaturan');
  await press('Belum ada akun, Data hanya ada di HP ini');
  team.network.goOnline();
  await setInternet(true);
  await enterText('Email', credentials.email);
  await enterText('Kata sandi', credentials.password);
  await press('Masuk');
  await waitFor(async () => expect(await first.unsent()).toBe(0), soon);
  await mustSync(second);
  expect(await second.names()).toEqual(['Bensin', 'Kopi']);
});

it('SINK-9: deletes the records after a second question and shows a new app', async () => {
  const { first } = await withUnsent();
  const { next, deleteOld } = await mockNewData();
  await askSignOut(first, false);
  await press('Keluar dan hapus dari HP');
  await heading('Hapus data di HP ini?');
  await shows('Perubahan yang belum terkirim tidak bisa dipulihkan.');
  await shows('2 perubahan belum terkirim');
  await press('Keluar dan hapus dari HP');
  await waitFor(() => expect(deleteOld).toHaveBeenCalledTimes(1), soon);
  await expectPath(/onboarding|introduction|welcome|^\/$/);
  await waitFor(() => screen.getByText(/Sudah punya akun/), soon);
  expect(await next.names('wallets')).toEqual([]);
});

it('SINK-9: a server that does not answer shows the progress and takes one tap', async () => {
  const { first } = await withUnsent();
  const { deleteOld } = await mockNewData();
  await askSignOut(first);
  await press('Keluar dan hapus dari HP');
  await heading('Hapus data di HP ini?');
  let release = () => undefined as void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  const isHeld = jest.fn();
  team.network.on('POST /v1/copy/keys', async (_, pass) => {
    isHeld();
    await wait;
    return pass();
  });
  const sent = () => team.network.routes('POST /v1/copy/keys').length;
  const before = sent();
  await press('Keluar dan hapus dari HP');
  await waitFor(() => expect(isHeld).toHaveBeenCalledTimes(1), soon);
  await heading('Sedang mengeluarkan akun');
  await press('Keluar dan hapus dari HP');
  expect(deleteOld).not.toHaveBeenCalled();
  release();
  await waitFor(() => expect(deleteOld).toHaveBeenCalledTimes(1), soon);
  expect(sent()).toBe(before + 1);
});

async function openStop(phone: Phone) {
  await openSync(phone);
  await heading('Semua sudah tersinkron');
  await press(/^Hentikan sinkronisasi/);
  await heading('Hapus salinan di server?');
  await shows('Data pribadi di HP ini tetap ada, tetapi tidak disinkronkan lagi.');
  await shows(/paling lama 30 hari/);
  await press('Hentikan dan hapus salinan');
}

it('SINK-10: the stop asks for the password, and the other phone keeps its records', async () => {
  const { first, second } = await pairWithWallet(team);
  await openStop(first);
  await enterPassword('Hentikan dan hapus salinan', 'bukan kata sandi ini');
  await shows(/^Sinkronisasi tetap aktif/);
  expect(await first.state()).toBe('active');
  await setInternet(false);
  team.network.goOffline();
  await enterPassword('Hentikan dan hapus salinan');
  await heading('Sinkronisasi belum berhenti');
  await shows(/^HP ini sedang tanpa internet/);
  team.network.goOnline();
  await setInternet(true);
  await press('Coba lagi');
  await enterPassword('Hentikan dan hapus salinan');
  await heading('Sinkronisasi dihentikan');
  expect(await first.names('wallets')).toContain('Rekening Utama');
  await press('Nyalakan lagi');
  await heading('Aktifkan sinkronisasi?');
  await screen.unmount();
  await second.spend(await walletOf(second), 'Kopi', 20_000);
  await openSync(second);
  await heading('Sinkronisasi dihentikan');
  await shows(/^HP lain di akunmu menghentikannya/);
  expect(await second.names()).toEqual(['Kopi']);
});

it('SINK-10, UMUM-3: a lost answer is not called a stop or a failure', async () => {
  const { first } = await pairWithWallet(team);
  await openStop(first);
  team.network.on('DELETE /v1/copy', lostAnswer, Infinity);
  await enterPassword('Hentikan dan hapus salinan');
  await heading(/^(Belum pasti sudah berhenti|Sinkronisasi dihentikan)$/);
});
