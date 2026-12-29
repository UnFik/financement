import { addFavorite, deleteFavorite } from '@/data/favorites/favoriteRepository';
import {
  createPhone,
  idOf,
  mustSync,
  readData,
  replaceCode,
  startTeam,
  type Phone,
} from '@/test/sync/phones';
import {
  expectEqual,
  onServer,
  pairWithWallet,
  recordsWithout,
  walletOf,
} from '@/test/sync/changesOnServer';
import { listPhones } from './phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const DAYS_36 = '2027-01-26T05:00:00.000Z';
const MORE_THAN_A_PAGE = 101;
const team = startTeam();

async function expectMissingFrom(phone: Phone, source: string) {
  const problems = await phone.problems();
  expect(problems.length).toBeGreaterThan(0);
  expect(new Set(problems.map((problem) => `${problem.kind} ${problem.phone}`))).toEqual(
    new Set([`missing ${source}`]),
  );
}

it('SINK-21: sends the 3 lost changes again after an older backup comes back', async () => {
  const { first, second } = await pairWithWallet(team);
  await team.server.makeBackup();
  const wallet = await walletOf(first);
  for (const name of ['Kopi', 'Bensin', 'Parkir']) await first.spend(wallet, name, 5_000);
  await mustSync(first, second);
  const before = await readData(first);
  await team.server.restore();
  await mustSync(second);
  expect(await second.problems()).toEqual([]);
  await mustSync(first, second);
  await expectEqual(first, second);
  expect(await readData(second)).toEqual(before);
});

it('SINK-21: names the phone of a missing change until the change arrives', async () => {
  const { first, second } = await pairWithWallet(team);
  const wallet = await walletOf(second);
  await second.spend(wallet, 'Kopi', 20_000);
  const lost = await second.spend(wallet, 'Bensin', 50_000);
  await second.spend(wallet, 'Parkir', 3_000);
  await mustSync(second);
  const { row } = await onServer(second, lost);
  expect(await team.server.change(`DELETE FROM changes WHERE change_id = ${row}`)).toBe(1);
  const before = await recordsWithout(first, []);
  await mustSync(first);
  expect(await first.names()).toEqual(['Gula', 'Kopi', 'Parkir']);
  expect(await recordsWithout(first, ['Kopi', 'Parkir'])).toEqual(before);
  const source = await idOf(second);
  await expectMissingFrom(first, source);
  expect((await listPhones(first.context)).find(({ id }) => id === source)?.name).toBe('HP B');
  await mustSync(first);
  await expectMissingFrom(first, source);
  await mustSync(second, first);
  expect(await first.names()).toEqual(['Bensin', 'Gula', 'Kopi', 'Parkir']);
  await expectEqual(first, second);
});

it('SINK-21: does not tell a missing part when the other phone is only offline', async () => {
  const { first, second } = await pairWithWallet(team);
  const wallet = await walletOf(second);
  for (let count = 1; count <= 5; count += 1) await second.spend(wallet, `Kopi ${count}`, 1_000);
  await mustSync(first);
  expect(await first.problems()).toEqual([]);
  expect(await second.unsent()).toBe(5);
});

it('SINK-21: tells after 24 hours that the server does not show the newest changes', async () => {
  const { first, second, credentials, code } = await pairWithWallet(team);
  const third = await createPhone('HP C');
  await team.join(third, credentials, code);
  await mustSync(third, second);
  const lost = await first.spend(await walletOf(first), 'Kopi', 20_000);
  await mustSync(first, second);
  await second.spend(await walletOf(second), 'Teh', 4_000);
  await mustSync(second);
  const source = await idOf(first);
  const { row } = await onServer(first, lost);
  await team.server.change(`DELETE FROM changes WHERE change_id = ${row}`);
  await mustSync(third);
  expect(await third.names()).toEqual(['Gula', 'Teh']);
  expect(await third.problems()).toEqual([]);
  third.context.setNow('2026-12-22T12:00:00.000Z');
  await mustSync(third);
  expect(await third.problems()).toEqual([{ kind: 'missing', phone: source }]);
  await mustSync(first, third);
  expect(await third.names()).toEqual(['Gula', 'Kopi', 'Teh']);
  expect(await third.problems()).toEqual([]);
});

it('SINK-21: waits for a removal on a later page than its empty box', async () => {
  const { first, second } = await pairWithWallet(team);
  const wallet = await walletOf(first);
  const favorite = { id: 'a3f7b0c4-52d1-4c0e-9b52-6f3f8f3d7a11', type: 'expense' } as const;
  await addFavorite(first.context, { ...favorite, name: 'Bubur ayam' });
  await mustSync(first);
  for (let count = 1; count <= MORE_THAN_A_PAGE; count += 1) {
    await first.spend(wallet, `Kopi ${count}`, 1_000);
  }
  await deleteFavorite(first.context, favorite.id);
  await mustSync(first);
  const emptied = await team.server.read<{ total: number }>(
    `SELECT count(*) AS total FROM changes WHERE length(box) = 0`,
  );
  expect(emptied[0]?.total).toBeGreaterThan(0);
  const start = team.network.sent.length;
  await mustSync(second);
  const sent = team.network.sent.slice(start).map(({ route }) => route);
  expect(sent.filter((route) => route.startsWith('GET /v1/copy/changes'))).toHaveLength(2);
  expect(sent.filter((route) => route.includes('repairs'))).toEqual([]);
  await expectEqual(first, second);
});

async function addOldChange(phone: Phone, names: readonly string[]) {
  const wallet = await walletOf(phone);
  for (const name of names) await phone.spend(wallet, name, 20_000);
  await mustSync(phone);
  phone.context.setNow(DAYS_36);
  await mustSync(phone);
  expect(await phone.count("sync_sent WHERE state = 'confirmed' AND box <> ''")).toBe(0);
}

it('SINK-21: locks an own change with an empty box again above the checkpoint of a new key', async () => {
  const { first, second, credentials } = await pairWithWallet(team);
  await team.server.makeBackup();
  const names = Array.from({ length: MORE_THAN_A_PAGE }, (_, index) => `Kopi ${index + 1}`);
  await addOldChange(first, names);
  const numbers = () =>
    first.context.database.all<{ number: number; change: string }>(
      `SELECT number, change_id AS "change" FROM sync_sent WHERE type = 'record' ORDER BY number
       LIMIT ${MORE_THAN_A_PAGE}`,
    );
  const before = await numbers();
  await team.server.restore();
  await mustSync(second);
  const code = await replaceCode(second);
  await mustSync(first);
  expect(await numbers()).toEqual(before);
  await mustSync(second);
  const third = await createPhone('HP C');
  await team.join(third, credentials, code);
  await mustSync(third, first);
  expect(await second.names()).toHaveLength(MORE_THAN_A_PAGE + 1);
  await expectEqual(first, second, third);
}, 60_000);

describe('a note from a phone that is not in the list', () => {
  async function removeTheSource(isKnown: boolean) {
    const { first, second, credentials, code } = await pairWithWallet(team);
    await team.server.makeBackup();
    await addOldChange(second, ['Kopi']);
    if (isKnown) await mustSync(first);
    await team.server.restore();
    await mustSync(second, first);
    await expectEqual(first, second);
    const source = await idOf(second);
    const newCode = await replaceCode(first, source);
    expect(newCode).not.toBe(code);
    await mustSync(first);
    const third = await createPhone('HP C');
    await team.join(third, credentials, newCode);
    await mustSync(third, first);
    expect(await third.names()).toEqual(['Gula', 'Kopi']);
    return { first, second, third, source };
  }

  it('SINK-21: closes nothing, and a phone with the change writes its own note', async () => {
    const { first, second, third } = await removeTheSource(true);
    await expectEqual(first, third);
    expect((await second.sync()).code).toBe('failed');
    expect(await second.names()).toEqual(['Gula', 'Kopi']);
  });

  it('SINK-21: opens the message again when no phone has the change', async () => {
    const { first, third, source } = await removeTheSource(false);
    await expectMissingFrom(first, source);
    await expectMissingFrom(third, source);
    expect(await readData(third)).toEqual(await readData(first));
  });
});
