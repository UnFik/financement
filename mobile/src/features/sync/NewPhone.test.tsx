import { encodeQR } from 'qr';
import { checkAccount, signIn } from '@/data/server/accountRepository';
import { checkPassword } from '@/data/sync/listSteps';
import { approvePhone, readPhoneQr } from '@/data/sync/phones';
import { listWallets } from '@/data/wallets/walletRepository';
import { setInternet } from '@/test/signals';
import { enterText } from '@/test/startApp';
import {
  enterPassword,
  heading,
  openSync,
  PASSWORD,
  press,
  readCode,
  screen,
  shows,
  soon,
  typeGroups,
  waitFor,
} from '@/test/syncPages';
import { walletOf } from '@/test/sync/changesOnServer';
import { createPhone, mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));
jest.mock('qr', () => ({ encodeQR: jest.fn(jest.requireActual('qr').encodeQR) }));

const team = startTeam();
const lockedTitle = 'Catatanmu masih terkunci';

async function lockedPhone(ownRecords = 0, ownWallet = 'Tunai') {
  const old = await createPhone('HP A');
  const { credentials, code } = await team.pair(async (first) => {
    const wallet = await first.addWallet('Rekening Utama', 500_000);
    await first.spend(wallet, 'Kopi Anggrek', 20_000);
    await first.spend(wallet, 'Bensin', 30_000);
    Object.assign(old, first);
  });
  await checkAccount(old.context);
  const phone = await createPhone('HP C');
  if (ownRecords > 0) {
    const wallet = await phone.addWallet(ownWallet, 80_000);
    for (let index = 1; index <= ownRecords; index += 1) {
      await phone.spend(wallet, `Gula ${index}`, 1_000);
    }
  }
  await signIn(phone.context, credentials);
  return { old, phone, code };
}

async function openCodePage(phone: Phone, isOnline = true) {
  await openSync(phone, undefined, isOnline);
  await heading(lockedTitle);
  await press(/^Ketik kode pemulihan/);
  await heading('Ketik kode pemulihan');
}

const shownQr = () => String(jest.mocked(encodeQR).mock.lastCall?.[0]);

async function letIn({ context }: Phone, text: string) {
  const read = await readPhoneQr(context, text);
  if (read.code !== 'ok') return read.code;
  const step = { password: PASSWORD, purpose: 'add_phone' } as const;
  await approvePhone(context, read.request, await checkPassword(context, step));
  return 'ok';
}

it('SINK-16: tells that the records are locked, without a number, also after a restart', async () => {
  const { phone } = await lockedPhone();
  for (let start = 1; start <= 2; start += 1) {
    await openSync(phone);
    await heading(lockedTitle);
    expect(screen.queryByText(/Rp|\d+ catatan/)).toBeNull();
    await screen.unmount();
  }
});

it('SINK-16: an old phone opens the records with the QR', async () => {
  const { old, phone } = await lockedPhone();
  await openSync(phone);
  await press(/^Pakai HP lama/);
  await heading('Pindai QR ini');
  expect(screen.getByLabelText('QR untuk dipindai HP lama')).toBeOnTheScreen();
  expect(await letIn(old, shownQr())).toBe('ok');
  await heading('Catatanmu sudah terbuka');
  await shows('2 catatan dan saldonya sekarang ada di HP ini juga.');
  await press('Ke Beranda');
  await waitFor(() => screen.getByText('Kopi Anggrek'), soon);
  expect(await phone.unsent()).toBe(0);
});

it('SINK-16: a QR that is too old is told, and a new QR works', async () => {
  const { old, phone } = await lockedPhone();
  await openSync(phone);
  await press(/^Pakai HP lama/);
  await heading('Pindai QR ini');
  const first = shownQr();
  await team.server.change('UPDATE joins SET expires_at = 1');
  await heading('QR tidak berlaku lagi');
  await press('Buat QR baru');
  await heading('Pindai QR ini');
  expect(shownQr()).not.toBe(first);
  expect(await letIn(old, shownQr())).toBe('ok');
  await heading('Catatanmu sudah terbuka');
});

it('SINK-16: the QR needs internet', async () => {
  const { phone } = await lockedPhone();
  await openSync(phone);
  await heading(lockedTitle);
  await setInternet(false);
  team.network.goOffline();
  await press(/^Pakai HP lama/);
  await heading('QR belum bisa dibuat');
  await shows(/^HP ini sedang tanpa internet/);
  team.network.goOnline();
  await setInternet(true);
  await press('Coba lagi');
  await heading('Pindai QR ini');
});

it('SINK-16: a wrong code keeps the records locked, and small letters are correct', async () => {
  const { phone, code } = await lockedPhone();
  await openCodePage(phone);
  await enterText('Kode pemulihan', code.replaceAll(/[A-Z0-9]/g, 'Z'));
  await press('Buka catatanku');
  await shows('Belum cocok. Catatanmu tetap terkunci.');
  expect(screen.queryByText(/Rp|\d+ catatan/)).toBeNull();
  await enterText('Kode pemulihan', code.toLowerCase().replaceAll(' ', ''));
  await press('Buka catatanku');
  await heading('Catatanmu sudah terbuka');
});

it('SINK-16: without internet the code is not called wrong', async () => {
  const { phone, code } = await lockedPhone();
  await openCodePage(phone);
  await setInternet(false);
  team.network.goOffline();
  await enterText('Kode pemulihan', code);
  await press('Buka catatanku');
  await heading('Perlu internet dulu');
  expect(screen.queryByText(/Belum cocok/)).toBeNull();
  team.network.goOnline();
  await setInternet(true);
  await press('Coba lagi');
  await heading('Catatanmu sudah terbuka');
});

it('SINK-7: asks before it joins, sends nothing before that, and "Batal" keeps both', async () => {
  const { old, phone, code } = await lockedPhone(1);
  await openCodePage(phone);
  await enterText('Kode pemulihan', code);
  await press('Buka catatanku');
  await heading('Gabungkan catatan?');
  expect(screen.getByLabelText('Di HP ini, 1 catatan')).toBeOnTheScreen();
  expect(screen.getByLabelText('Di akun, 2 catatan')).toBeOnTheScreen();
  await press('Batal');
  await waitFor(() => expect(screen).toHavePathname('/'));
  await mustSync(old);
  expect(await old.names()).toEqual(['Bensin', 'Kopi Anggrek']);
  expect(await phone.names()).toEqual(['Gula 1']);
  await screen.unmount();
  await openSync(phone);
  await heading('Gabungkan catatan?');
  await press('Gabungkan');
  await heading('3 catatan sudah digabung');
  await shows('1 dari HP ini dan 2 dari akunmu.');
  await waitFor(async () => expect(await phone.unsent()).toBe(0), soon);
  await mustSync(old);
  expect(await old.names()).toEqual(['Bensin', 'Gula 1', 'Kopi Anggrek']);
});

it('SINK-7: a phone with a wallet and no records is asked too, in correct words', async () => {
  const { phone, code } = await lockedPhone();
  await phone.addWallet('Celengan', 80_000);
  await openCodePage(phone);
  await enterText('Kode pemulihan', code);
  await press('Buka catatanku');
  await heading('Gabungkan catatan?');
  await shows(/^HP ini dan akunmu sama-sama berisi data\./);
  expect(screen.getByLabelText('Di HP ini, Tanpa catatan')).toBeOnTheScreen();
  expect(screen.getByLabelText('Di akun, 2 catatan')).toBeOnTheScreen();
  await press('Gabungkan');
  await heading('2 catatan sudah digabung');
});

it('SINK-7: equal names get a number after the join, and the user can change it', async () => {
  const { old, phone, code } = await lockedPhone(1, 'Rekening Utama');
  await openCodePage(phone);
  await enterText('Kode pemulihan', code);
  await press('Buka catatanku');
  await press('Gabungkan');
  await heading('3 catatan sudah digabung');
  await shows(/Nama yang sama diberi angka\. Ketuk untuk menggantinya\.$/);
  await press(/^Rekening Utama \(2\), /);
  await heading('Ganti nama Rekening Utama (2)');
  await enterText('Nama dompet', 'Rekening Utama');
  await press('Simpan');
  await shows('Dompet Rekening Utama sudah ada. Pakai nama lain.');
  await enterText('Nama dompet', 'Rekening kedua');
  await press('Simpan');
  await shows('Nama sudah diganti');
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Rekening Utama/ })).toBeNull());
  await waitFor(async () => expect(await phone.unsent()).toBe(0), soon);
  await mustSync(old);
  for (const { context } of [old, phone]) {
    const wallets = await listWallets(context);
    const found = wallets.map(({ name, balance }) => [name, balance.amount]);
    expect(Object.fromEntries(found)).toEqual({
      'Rekening Utama': expect.any(Number),
      'Rekening kedua': expect.any(Number),
    });
  }
});

it('SINK-18: a wrong password and a cancel keep the locked copy', async () => {
  const { phone, code } = await lockedPhone();
  await openSync(phone);
  await press(/^HP dan kode hilang/);
  await heading('HP dan kode hilang');
  await press('Mulai baru di akun ini');
  await heading('Hapus salinan terkunci?');
  await press('Batal');
  await press('Mulai baru di akun ini');
  await press('Lanjut');
  await enterPassword('Hapus dan mulai baru', 'bukan kata sandi ini');
  await shows(/^Salinan terkunci belum dihapus/);
  await press('Batal');
  await press('Coba lagi nanti');
  await press(/^Ketik kode pemulihan/);
  await enterText('Kode pemulihan', code);
  await press('Buka catatanku');
  await heading('Catatanmu sudah terbuka');
});

it('SINK-18: a new start needs the password, and the old phone is told', async () => {
  const { old, phone } = await lockedPhone(1);
  await openSync(phone);
  await press(/^HP dan kode hilang/);
  await press('Mulai baru di akun ini');
  await press('Lanjut');
  await setInternet(false);
  team.network.goOffline();
  await enterPassword('Hapus dan mulai baru');
  await heading('Belum bisa mulai baru');
  await shows(/^HP ini sedang tanpa internet/);
  team.network.goOnline();
  await setInternet(true);
  await press('Coba lagi');
  await enterPassword('Hapus dan mulai baru');
  await heading('Akunmu siap dimulai lagi');
  await press('Nyalakan sinkronisasi');
  await heading('Aktifkan sinkronisasi?');
  await press('Izinkan dan sinkronkan');
  const code = await readCode();
  await typeGroups(code);
  await press('Nyalakan sinkronisasi');
  await heading('Semua sudah tersinkron');
  await screen.unmount();

  await old.spend(await walletOf(old), 'Parkir', 3_000);
  await openSync(old);
  await heading('Akunmu dimulai baru');
  expect(await old.names()).toHaveLength(3);
  await press('Buka catatan akun');
  await press(/^Ketik kode pemulihan/);
  await enterText('Kode pemulihan', code);
  await press('Buka catatanku');
  await heading('Gabungkan catatan?');
  expect(screen.getByLabelText('Di HP ini, 3 catatan')).toBeOnTheScreen();
  expect(screen.getByLabelText('Di akun, 1 catatan')).toBeOnTheScreen();
});
