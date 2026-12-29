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
  signUp,
  typeGroups,
  waitFor,
} from '@/test/syncPages';
import { signIn } from '@/data/server/accountRepository';
import { setInternet } from '@/test/signals';
import { walletOf } from '@/test/sync/changesOnServer';
import { lostAnswer, noConnection } from '@/test/sync/network';
import {
  createPhone,
  idOf,
  mustSync,
  replaceCode,
  startSync,
  startTeam,
  type Phone,
} from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const removal = { name: /^Lepas HP/ };
const noCode = () => expect(screen.queryByLabelText(/^Kelompok \d/)).toBeNull();

async function openPhones(phone: Phone, isOnline = true) {
  await openSync(phone, undefined, isOnline);
  await press(/^HP di akunmu/);
  await shows(/HP( ini)? bisa membuka catatan di akunmu/);
}

async function askRemoval(phone: Phone, name = 'HP B') {
  await openPhones(phone);
  await press(new RegExp(`^Lepas ${name},`));
  await heading(`Lepas ${name}?`);
}

async function threePhones(name = 'HP C') {
  const phones = await pairWithWallet(team);
  const third = await createPhone(name);
  await team.join(third, phones.credentials, phones.code);
  await mustSync(third, phones.first, phones.second);
  return { ...phones, third };
}

const phonesOf = async (phone: Phone) => {
  await screen.unmount();
  await openPhones(phone);
  return screen.queryAllByRole('button', removal).length + 1;
};

it('SINK-23: shows the phones that can open the records, also without internet', async () => {
  const { first, credentials } = await pairWithWallet(team);
  const locked = await createPhone('HP C');
  await signIn(locked.context, credentials);
  await mustSync(first);
  for (const isOnline of [true, false]) {
    if (!isOnline) team.network.goOffline();
    await openPhones(first, isOnline);
    await shows('2 HP bisa membuka catatan di akunmu.');
    expect(screen.getByLabelText('HP A, Sedang dipakai, HP ini')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', removal)).toHaveLength(1);
    expect(screen.getByRole('button', { name: /^Lepas HP B, / })).toBeOnTheScreen();
    expect(screen.queryByText('HP C')).toBeNull();
    await screen.unmount();
  }
});

it('SINK-23: the only phone has no "Lepas" and tells about the recovery code', async () => {
  const phone = await createPhone('HP A');
  await signUp(team, phone);
  await startSync(phone);
  await mustSync(phone);
  await openPhones(phone);
  expect(screen.queryAllByRole('button', removal)).toEqual([]);
  await shows(/hanya kode pemulihan yang bisa membuka catatanmu di HP lain/);
  await press('Hubungkan HP baru');
  await waitFor(() => expect(screen).toHavePathname('/account/sync/phones/connect'));
});

it('SINK-23: tells phones with the same name apart, and shows "HP lain" without a name', async () => {
  const { first, second } = await threePhones('HP B');
  await openPhones(first);
  expect(screen.getByRole('button', { name: /^Lepas HP B, / })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: /^Lepas HP B \(2\), .*paling baru/ }),
  ).toBeOnTheScreen();
  await screen.unmount();
  const values = [await idOf(second)];
  await first.context.database.run('UPDATE sync_phones SET name = NULL WHERE phone_id = ?', values);
  await openPhones(first);
  expect(screen.getByRole('button', { name: /^Lepas HP lain, / })).toBeOnTheScreen();
});

it('SINK-23: explains the removal, and "Batal" keeps the phone', async () => {
  const { first, second } = await pairWithWallet(team);
  await askRemoval(first);
  await shows(/tidak menerima atau mengirim perubahan lagi. Catatan yang sudah ada di sana/);
  await shows(/juga dibuat kode pemulihan baru/);
  await press('Batal');
  expect(await phonesOf(first)).toBe(2);
  await mustSync(second);
});

it('SINK-23: removes a phone after the password and the groups of the new code', async () => {
  const { first, second, third, credentials, code } = await threePhones();
  await askRemoval(first);
  await press('Lanjut');
  noCode();
  await enterPassword('Lanjut', 'bukan kata sandi ini');
  await shows(/^HP B belum dilepas/);
  noCode();
  await enterPassword('Lanjut');
  const next = await readCode();
  await typeGroups(next, () => 'ZZZZ ZZZZ');
  await press('Lepas dan ganti kode');
  await shows(/^Belum cocok/);
  await mustSync(second);
  await press('Lihat kode lagi');
  expect(await readCode()).toBe(next);
  await typeGroups(next);
  await press('Lepas dan ganti kode');
  await heading('HP B sudah dilepas');
  await shows(/^Pakai kode pemulihan baru/);
  await press('Selesai');
  await shows('2 HP bisa membuka catatan di akunmu.');
  expect(screen.queryByRole('button', { name: /^Lepas HP B/ })).toBeNull();
  await first.spend(await walletOf(first), 'Kopi', 20_000);
  await mustSync(first, third);
  expect(await third.names()).toEqual(['Kopi']);
  expect(await phonesOf(third)).toBe(2);
  expect(await opens(credentials, code)).toBe(false);
  expect(await opens(credentials, next)).toBe(true);
  await second.spend(await walletOf(second), 'Teh', 4_000);
  await screen.unmount();
  await openSync(second);
  await heading('HP ini sudah dilepas');
  expect(await second.names()).toEqual(['Teh']);
  await mustSync(third);
  expect(await third.names()).toEqual(['Kopi']);
});

it('SINK-23: a stop before the end keeps the phone and asks for the password again', async () => {
  const { first, second, credentials, code } = await pairWithWallet(team);
  await askRemoval(first);
  await press('Lanjut');
  await enterPassword('Lanjut');
  const next = await readCode();
  await press('Kembali');
  await waitFor(() => screen.getByLabelText('Kata sandi akun'));
  await press('Batal');
  await shows('2 HP bisa membuka catatan di akunmu.');
  await press(/^Lepas HP B,/);
  await press('Lanjut');
  await waitFor(() => screen.getByLabelText('Kata sandi akun'));
  noCode();
  await mustSync(second);
  expect(await opens(credentials, next)).toBe(false);
  expect(await opens(credentials, code)).toBe(true);
});

it('SINK-23: without internet it does not tell that the phone is removed', async () => {
  const { first, second } = await pairWithWallet(team);
  await askRemoval(first);
  await press('Lanjut');
  await setInternet(false);
  team.network.goOffline();
  await enterPassword('Lanjut');
  await heading('HP B belum dilepas');
  await shows(/^HP ini sedang tanpa internet. HP itu masih ada di akunmu/);
  team.network.goOnline();
  await setInternet(true);
  await mustSync(second);
});

it.each([
  ['removed', lostAnswer, 'HP B sudah dilepas', true],
  ['in the list', noConnection, 'HP B belum dilepas', false],
] as const)(
  'SINK-23: after a stop of the connection it tells that the phone is %s, and it is true',
  async (_, rule, title, isRemoved) => {
    const { first, second, credentials, code } = await pairWithWallet(team);
    await askRemoval(first);
    await press('Lanjut');
    await enterPassword('Lanjut');
    const next = await readCode();
    await typeGroups(next);
    team.network.on('POST /v1/copy/keys', async (sent, pass) => {
      team.network.goOffline();
      return rule(sent, pass);
    });
    await press('Lepas dan ganti kode');
    await heading('Belum pasti HP B sudah dilepas');
    team.network.goOnline();
    await press('Periksa lagi');
    await heading(title);
    expect((await second.sync()).code).toBe(isRemoved ? 'failed' : 'done');
    expect(await opens(credentials, next)).toBe(isRemoved);
    expect(await opens(credentials, code, 'HP E')).toBe(!isRemoved);
  },
);

it('SINK-23: two phones remove a phone at the same time, and only one code works', async () => {
  const { first, second, third, credentials } = await threePhones();
  await askRemoval(first, 'HP C');
  await press('Lanjut');
  await enterPassword('Lanjut');
  const next = await readCode();
  await typeGroups(next);
  let other = '';
  team.network.on('POST /v1/copy/keys', async (_, pass) => {
    other = await replaceCode(second, await idOf(third));
    return pass();
  });
  await press('Lepas dan ganti kode');
  await heading('HP C sudah dilepas');
  await shows(/^Kode yang baru tampil di HP ini tidak berlaku/);
  expect(await opens(credentials, next)).toBe(false);
  expect(await opens(credentials, other)).toBe(true);
  await press('Selesai');
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Lepas HP C/ })).toBeNull());
});

it('SINK-23: after the last other phone is removed, this phone keeps all and syncs', async () => {
  const { first } = await pairWithWallet(team);
  await first.spend(await walletOf(first), 'Kopi', 20_000);
  await askRemoval(first);
  await press('Lanjut');
  await enterPassword('Lanjut');
  await typeGroups(await readCode());
  await press('Lepas dan ganti kode');
  await heading('HP B sudah dilepas');
  await press('Selesai');
  await shows('HP ini bisa membuka catatan di akunmu.');
  await mustSync(first);
  expect(await first.names()).toEqual(['Kopi']);
});
