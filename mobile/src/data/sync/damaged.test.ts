import { idOf, mustSync, readData, startTeam } from '@/test/sync/phones';
import {
  expectEqual,
  onServer,
  pairWithWallet,
  recordsWithout,
  walletOf,
  type OnServer,
} from '@/test/sync/changesOnServer';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const damageBox = ({ row }: OnServer) =>
  team.server.change(
    `UPDATE changes SET box = CAST(substr(box, 1, 40) ||
       CASE WHEN substr(box, 41, 1) = x'00' THEN x'01' ELSE x'00' END ||
       substr(box, 42) AS BLOB) WHERE change_id = ${row}`,
  );

it('SINK-20: refuses one damaged record, tells it without its content and repairs it', async () => {
  const messages = (['log', 'warn', 'error', 'info', 'debug'] as const).map((name) =>
    jest.spyOn(console, name).mockImplementation(() => undefined),
  );
  const { first, second } = await pairWithWallet(team);
  const wallet = await walletOf(first);
  const before = await recordsWithout(second, []);
  await first.spend(wallet, 'Kopi', 20_000);
  const damaged = await first.spend(wallet, 'Bensin', 43_217);
  await first.spend(wallet, 'Parkir', 3_000);
  await mustSync(first);
  expect(await damageBox(await onServer(first, damaged))).toBe(1);
  await mustSync(second);
  expect(await second.names()).toEqual(['Gula', 'Kopi', 'Parkir']);
  expect(await recordsWithout(second, ['Kopi', 'Parkir'])).toEqual(before);
  expect(await second.problems()).toEqual([{ kind: 'damaged', phone: await idOf(first) }]);
  const told = JSON.stringify([
    messages.map(({ mock }) => mock.calls),
    await second.context.database.all('SELECT * FROM sync_problems'),
  ]);
  expect(told).not.toMatch(/Bensin|43217|43\.217/);
  messages.forEach((message) => message.mockRestore());
  await mustSync(first, second);
  expect(await second.names()).toEqual(['Bensin', 'Gula', 'Kopi', 'Parkir']);
  await expectEqual(first, second);
});

it.each([
  ['the box', ['box']],
  ['the box and its hash', ['box', 'box_hash']],
])('SINK-20: refuses two records that exchange %s', async (_, columns) => {
  const { first, second } = await pairWithWallet(team);
  const wallet = await walletOf(first);
  const coffee = await first.spend(wallet, 'Kopi', 20_000);
  const fuel = await first.spend(wallet, 'Bensin', 50_000);
  await mustSync(first);
  const [one, two] = [await onServer(first, coffee), await onServer(first, fuel)];
  const exchanged = await team.server.change(
    `UPDATE changes SET ${columns.map((name) => `${name} = other.${name}`).join(', ')}
     FROM (SELECT * FROM changes) other
     WHERE (changes.change_id = ${one.row} AND other.change_id = ${two.row})
       OR (changes.change_id = ${two.row} AND other.change_id = ${one.row})`,
  );
  expect(exchanged).toBe(2);
  await mustSync(second);
  expect(await second.names()).toEqual(['Gula']);
  const kinds = (await second.problems()).map(({ kind }) => kind);
  expect(kinds).toEqual(['damaged', 'damaged']);
});

it('SINK-20: keeps the new amount when an old version comes again', async () => {
  const { first, second } = await pairWithWallet(team);
  const coffee = await first.spend(await walletOf(first), 'Kopi', 20_000);
  await mustSync(first, second);
  const old = await onServer(first, coffee);
  await first.change(coffee, 25_000);
  await mustSync(first, second);
  const before = await readData(second);
  const { place, row } = await onServer(first, coffee);
  await team.server.change(
    `UPDATE changes SET (box, box_hash, header) = (
       SELECT box, box_hash, header FROM changes old WHERE old.change_id = ${old.row}
     ) WHERE change_id = ${row}`,
  );
  await second.context.database.run('UPDATE sync_state SET last_place = ?', [place - 1]);
  await mustSync(second);
  expect(await readData(second)).toEqual(before);
  expect(await second.problems()).toEqual([{ kind: 'damaged', phone: await idOf(first) }]);
});
