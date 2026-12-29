import { listWallets } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import {
  createPhone,
  mustSync,
  readData,
  startSync,
  startTeam,
  type Phone,
} from '@/test/sync/phones';
import { getJoinQuestion, mergeRecords } from './join';
import { forgetCopy } from './sessionState';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const shownWallets = async ({ context }: Phone) =>
  Object.fromEntries(
    (await listWallets(context)).map(({ id, name, balance }) => [id, { name, balance }]),
  );

async function meetTwoSets() {
  const first = await createPhone('HP A');
  const firstWallet = await first.addWallet('Tunai', 100_000);
  for (const name of ['Kopi', 'Bensin', 'Parkir']) await first.spend(firstWallet, name, 10_000);
  const credentials = await team.signUp(first);
  const code = await startSync(first);
  await mustSync(first);

  const second = await createPhone('HP B');
  second.context.setNow('2026-12-21T06:00:00.000Z');
  const secondWallet = await second.addWallet('Tunai', 50_000);
  for (const name of ['Roti', 'Teh']) await second.spend(secondWallet, name, 5_000);
  const before = await readData(second);
  await team.join(second, credentials, code);
  await mustSync(second);
  return { first, second, firstWallet, secondWallet, before };
}

it('SINK-7: asks before it writes or sends a record, and "Gabungkan" keeps all records', async () => {
  const { first, second, firstWallet, secondWallet, before } = await meetTwoSets();

  expect(await second.state()).toBe('join_question');
  expect(await getJoinQuestion(second.context)).toEqual({ onPhone: 2, inAccount: 3 });
  expect(await readData(second)).toEqual(before);
  await mustSync(first);
  expect(await first.names()).toEqual(['Bensin', 'Kopi', 'Parkir']);

  await mergeRecords(second.context);
  expect(await getJoinQuestion(second.context)).toBeNull();
  expect(await second.names()).toEqual(['Bensin', 'Kopi', 'Parkir', 'Roti', 'Teh']);
  await mustSync(second, first);

  const wallets = await shownWallets(first);
  expect(await shownWallets(second)).toEqual(wallets);
  expect(wallets[firstWallet]?.balance).toEqual(rupiah(70_000));
  expect(wallets[secondWallet]?.balance).toEqual(rupiah(40_000));
  const names = Object.values(wallets).map(({ name }) => name);
  expect(names.sort()).toEqual(['Tunai', 'Tunai (2)']);
  expect(await readData(first)).toEqual(await readData(second));
  expect([await first.state(), await second.state()]).toEqual(['active', 'active']);
});

it('SINK-7: "Batal" keeps the question, and new records stay on the phone', async () => {
  const { first, second, secondWallet } = await meetTwoSets();
  await second.spend(secondWallet, 'Gula', 1_000);
  await mustSync(second, second, first);

  expect(await second.state()).toBe('join_question');
  expect(await getJoinQuestion(second.context)).toEqual({ onPhone: 3, inAccount: 3 });
  expect(await second.names()).toEqual(['Gula', 'Roti', 'Teh']);
  expect(await first.names()).toEqual(['Bensin', 'Kopi', 'Parkir']);
});

it('SINK-7: "Gabungkan" works without internet, and the phone sends its records later', async () => {
  const { first, second } = await meetTwoSets();
  team.network.goOffline();
  await mergeRecords(second.context);
  expect(await second.names()).toEqual(['Bensin', 'Kopi', 'Parkir', 'Roti', 'Teh']);
  team.network.goOnline();
  await mustSync(second, first);
  expect(await readData(first)).toEqual(await readData(second));
});

it('SINK-7: does not ask a phone that has only records of the account', async () => {
  const { first, credentials, code } = await team.pair(async (phone) => {
    await phone.spend(await phone.addWallet('Tunai', 100_000), 'Kopi', 10_000);
  });
  await first.context.database.write(async (sql) => {
    await sql.run('DELETE FROM account');
    await forgetCopy(sql);
  });
  await team.join(first, credentials, code);
  await mustSync(first);
  expect(await getJoinQuestion(first.context)).toBeNull();
  expect(await first.state()).toBe('active');
  expect(await first.names()).toEqual(['Kopi']);
  expect(await first.unsent()).toBe(0);
});

it('SINK-7: a different account gets the records only after "Gabungkan"', async () => {
  const {
    first: other,
    credentials,
    code,
  } = await team.pair(async (phone) => {
    await phone.spend(await phone.addWallet('Bank Melati', 200_000), 'Listrik', 50_000);
  });
  const { second: phone } = await team.pair(async (first) => {
    await first.spend(await first.addWallet('Tunai', 100_000), 'Kopi', 10_000);
  });
  await phone.context.database.run('DELETE FROM account');
  await team.join(phone, credentials, code);
  await mustSync(phone);
  expect(await getJoinQuestion(phone.context)).toEqual({ onPhone: 1, inAccount: 1 });
  expect(await phone.names()).toEqual(['Kopi']);
  await mustSync(other);
  expect(await other.names()).toEqual(['Listrik']);

  await mergeRecords(phone.context);
  await mustSync(phone, other);
  expect(await other.names()).toEqual(['Kopi', 'Listrik']);
  expect(await readData(phone)).toEqual(await readData(other));
});
