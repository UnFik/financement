import {
  enterPassword,
  heading,
  opens,
  openSync,
  pairWithWallet,
  press,
  readCode,
  screen,
  shows,
  typeGroups,
  waitFor,
} from '@/test/syncPages';
import { setInternet } from '@/test/signals';
import { lostAnswer, noConnection } from '@/test/sync/network';
import { createPhone, mustSync, replaceCode, startTeam, type Phone } from '@/test/sync/phones';
import { walletOf } from '@/test/sync/changesOnServer';
import { signIn } from '@/data/server/accountRepository';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const noCode = () => expect(screen.queryByLabelText(/^Kelompok \d/)).toBeNull();

async function openCode(phone: Phone) {
  await openSync(phone);
  await press(/^Kode pemulihan/);
  await press('Buat kode baru');
}

async function showNewCode(phone: Phone) {
  await openCode(phone);
  await enterPassword('Lanjut');
  return readCode();
}

it('SINK-19: the password comes first, and the old code works until the groups are correct', async () => {
  const { first, second, credentials, code } = await pairWithWallet(team);
  await openCode(first);
  noCode();
  await enterPassword('Lanjut', 'bukan kata sandi ini');
  await shows(/^Kata sandi/);
  noCode();
  await enterPassword('Lanjut');
  const next = await readCode();
  expect(next).not.toBe(code);
  await shows(/Kode lama masih berlaku sampai/);
  await typeGroups(next, () => 'ZZZZ ZZZZ');
  await press('Ganti kode');
  await shows(/^Belum cocok/);
  expect(await opens(credentials, next)).toBe(false);
  expect(await opens(credentials, code)).toBe(true);
  await press('Lihat kode lagi');
  expect(await readCode()).toBe(next);
  await typeGroups(next, (text) => text.toLowerCase());
  await press('Ganti kode');
  await heading('Kode baru sudah berlaku');
  await shows(/Kode lama tidak bisa lagi membuka catatan dari server/);
  await shows(/Salinan yang sudah ia ambil sebelumnya tidak bisa ditarik/);
  expect(await opens(credentials, code)).toBe(false);
  expect(await opens(credentials, next, 'HP E')).toBe(true);
  await first.spend(await walletOf(first), 'Kopi', 20_000);
  await mustSync(first, second);
  expect(await second.names()).toEqual(['Kopi']);
});

it('SINK-19: a stop keeps the old code, and a new try asks for the password again', async () => {
  const { first, credentials, code } = await pairWithWallet(team);
  const stopped = await showNewCode(first);
  await press('Kembali');
  await waitFor(() => screen.getByLabelText('Kata sandi akun'));
  await enterPassword('Lanjut');
  const closed = await readCode();
  expect(closed).not.toBe(stopped);
  await screen.unmount();
  await openSync(first);
  await press(/^Kode pemulihan/);
  await heading('Kode belum diganti');
  await shows(/Kode lamamu masih berlaku/);
  await press('Coba lagi');
  await waitFor(() => screen.getByLabelText('Kata sandi akun'));
  noCode();
  expect(await opens(credentials, stopped)).toBe(false);
  expect(await opens(credentials, closed)).toBe(false);
  expect(await opens(credentials, code)).toBe(true);
});

it('SINK-19: without internet it tells the cause, and the old code works', async () => {
  const { first, credentials, code } = await pairWithWallet(team);
  await openCode(first);
  await setInternet(false);
  team.network.goOffline();
  await enterPassword('Lanjut');
  await heading('Kode belum diganti');
  await shows(/^HP ini sedang tanpa internet. Kode lamamu masih berlaku/);
  team.network.goOnline();
  await setInternet(true);
  expect(await opens(credentials, code)).toBe(true);
});

it('SINK-19: without internet after the code is shown, the new code does not work', async () => {
  const { first, credentials, code } = await pairWithWallet(team);
  const next = await showNewCode(first);
  await setInternet(false);
  team.network.goOffline();
  await typeGroups(next);
  await press('Ganti kode');
  await heading('Kode belum diganti');
  await shows(/^HP ini tidak tersambung ke server/);
  team.network.goOnline();
  await setInternet(true);
  expect(await opens(credentials, next)).toBe(false);
  expect(await opens(credentials, code)).toBe(true);
});

it.each([
  ['the new code', lostAnswer, 'Kode baru sudah berlaku', true],
  ['the old code', noConnection, 'Kode belum diganti', false],
] as const)(
  'SINK-19: after a stop of the connection it tells that %s works, and it is true',
  async (_, rule, title, isNew) => {
    const { first, credentials, code } = await pairWithWallet(team);
    const next = await showNewCode(first);
    await typeGroups(next);
    team.network.on('POST /v1/copy/keys', async (sent, pass) => {
      team.network.goOffline();
      return rule(sent, pass);
    });
    await press('Ganti kode');
    await heading('Belum pasti kode mana yang berlaku');
    await shows(/Simpan dulu kode lama dan kode baru/);
    await press('Periksa lagi');
    await heading('Belum pasti kode mana yang berlaku');
    team.network.goOnline();
    await press('Periksa lagi');
    await heading(title);
    expect(await opens(credentials, next)).toBe(isNew);
    expect(await opens(credentials, code, 'HP E')).toBe(!isNew);
  },
);

it('SINK-19: when another phone was faster, it tells that this code does not work', async () => {
  const { first, second, credentials } = await pairWithWallet(team);
  const next = await showNewCode(first);
  await typeGroups(next);
  let other = '';
  team.network.on('POST /v1/copy/keys', async (_, pass) => {
    other = await replaceCode(second);
    return pass();
  });
  await press('Ganti kode');
  await heading('Kode belum diganti');
  await shows(/^HP lain mengubah akunmu lebih dulu/);
  expect(await opens(credentials, next)).toBe(false);
  expect(await opens(credentials, other)).toBe(true);
});

it('SINK-19: a locked phone does not offer a new code', async () => {
  const { credentials } = await pairWithWallet(team);
  const locked = await createPhone('HP C');
  await signIn(locked.context, credentials);
  await openSync(locked, '/account/sync/code');
  await heading('Catatanmu masih terkunci');
  expect(screen.queryByRole('button', { name: /Buat kode baru/ })).toBeNull();
});

it('SINK-19: after 10 minutes the new code does not work, and the password is needed again', async () => {
  const { first, credentials, code } = await pairWithWallet(team);
  const next = await showNewCode(first);
  await typeGroups(next);
  await team.server.change('UPDATE permissions SET expires_at = 1');
  await press('Ganti kode');
  await shows('Kata sandi perlu dimasukkan lagi.');
  noCode();
  expect(await opens(credentials, next)).toBe(false);
  expect(await opens(credentials, code)).toBe(true);
});
