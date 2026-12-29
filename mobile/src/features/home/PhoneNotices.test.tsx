import {
  heading,
  openSync,
  pairWithWallet,
  press,
  screen,
  shows,
  soon,
  waitFor,
} from '@/test/syncPages';
import { deleteAndSignOut } from '@/data/sync/signOut';
import {
  createPhone,
  idOf,
  mustSync,
  replaceCode,
  startTeam,
  type Phone,
} from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const openHome = async (phone: Phone) => {
  await openSync(phone, '/');
  await heading('Beranda');
  await waitFor(() => screen.getByRole('button', { name: /^Saldo pribadi/ }), soon);
};
const noNotice = () => expect(screen.queryByRole('button', { name: 'Mengerti' })).toBeNull();

async function threePhones() {
  const phones = await pairWithWallet(team);
  await phones.first.context.database.run('DELETE FROM sync_notices');
  const third = await createPhone('HP C');
  await team.join(third, phones.credentials, phones.code);
  await mustSync(third, phones.first, phones.second);
  return { ...phones, third };
}

it('SINK-23: tells about a new phone until the user reads it, and only on the other phones', async () => {
  const { first, third } = await threePhones();
  for (let start = 1; start <= 2; start += 1) {
    await openHome(first);
    await heading('HP C ditambahkan');
    await screen.unmount();
  }
  await openHome(first);
  await press('Mengerti');
  await waitFor(noNotice);
  await screen.unmount();
  await openHome(first);
  noNotice();
  await screen.unmount();
  await openHome(third);
  noNotice();
});

it('SINK-23: the notice leads to the page where the phone can be removed', async () => {
  const { first } = await threePhones();
  await openHome(first);
  await press('Lihat HP di akunmu');
  await shows('3 HP bisa membuka catatan di akunmu.');
  expect(screen.getByRole('button', { name: /^Lepas HP C/ })).toBeOnTheScreen();
});

it('SINK-23: one notice tells about the removal and the new code, without the code', async () => {
  const { first, second, third } = await threePhones();
  await second.context.database.run('DELETE FROM sync_notices');
  const code = await replaceCode(first, await idOf(third));
  await mustSync(second);
  await openHome(second);
  await heading('HP C dilepas');
  await shows(/^Kode pemulihan juga diganti/);
  expect(screen.getAllByRole('button', { name: 'Mengerti' })).toHaveLength(1);
  for (const group of code.split(' ')) {
    expect(screen.queryByText(new RegExp(group))).toBeNull();
  }
  await press('Mengerti');
  await waitFor(noNotice);
  await screen.unmount();
  await openHome(first);
  expect(screen.queryByRole('header', { name: 'HP C dilepas' })).toBeNull();
  expect(screen.queryByRole('header', { name: 'Kode pemulihan diganti' })).toBeNull();
});

it('SINK-19, SINK-23: tells that only the code was replaced', async () => {
  const { first, second } = await pairWithWallet(team);
  await replaceCode(first);
  await mustSync(second);
  await openHome(second);
  await heading('Kode pemulihan diganti');
  await shows(/^Kode baru dibuat di HP lain dan kode lama tidak berlaku/);
});

it('SINK-23: a phone that left by itself is not told as a new code', async () => {
  const { first, second } = await pairWithWallet(team);
  await first.context.database.run('DELETE FROM sync_notices');
  const { context } = await createPhone('HP B');
  await deleteAndSignOut(second.context, async () => ({
    context,
    deleteOld: async () => undefined,
  }));
  await mustSync(first);
  await openHome(first);
  await heading('HP B keluar');
  await shows(/Kode pemulihanmu tidak berubah/);
});
