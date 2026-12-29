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
import { setInternet } from '@/test/signals';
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
    /^Nominal, nama, kategori, dompet, tanggal, dan isi catatan tambahan/,
    /^Foto struk yang dibaca AI tidak memakai kunci ini/,
    /paling lama 30 hari/,
  ]) {
    expect(screen.getByText(text)).toBeOnTheScreen();
  }
  expect(screen.getByLabelText('Yang dikirim, 2 catatan pribadi dan saldonya')).toBeOnTheScreen();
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
