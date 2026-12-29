import { lostAnswer, noConnection } from '@/test/sync/network';
import { mustSync, readData, startTeam, type Phone } from '@/test/sync/phones';
import { syncNow } from './syncNow';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const SEND = 'POST /v1/copy/changes';
const team = startTeam();

async function addTen(count = 10) {
  const { first, second } = await team.pair();
  const wallet = await first.addWallet('Tunai', 500_000);
  await mustSync(first, second);
  const before = await countOnServer();
  for (let number = 1; number <= count; number += 1) {
    await first.spend(wallet, `Kopi ${number}`, 1_000);
  }
  return { first, second, sent: async () => (await countOnServer()) - before };
}

const countOnServer = async () => {
  const [row] = await team.server.read<{ total: number }>('SELECT count(*) AS total FROM changes');
  return row?.total ?? 0;
};

async function expectEachOnce(first: Phone, second: Phone, count: number) {
  expect(await second.count('records')).toBe(count);
  expect(await readData(second)).toEqual(await readData(first));
  expect([await first.unsent(), await second.unsent()]).toEqual([0, 0]);
  expect([await first.problems(), await second.problems()]).toEqual([[], []]);
}

it('SINK-4: sends the same bytes again when the answer of the server is lost', async () => {
  const { first, second, sent } = await addTen();
  team.network.on(SEND, lostAnswer);
  expect(await first.sync()).toEqual({
    code: 'failed',
    reason: 'no_connection',
    waitSeconds: null,
  });
  expect(await sent()).toBe(10);
  expect(await first.unsent()).toBe(10);
  await mustSync(first, second);

  const bodies = team.network.sent.filter(({ route }) => route === SEND).slice(-2);
  expect(bodies).toHaveLength(2);
  expect(bodies[0]?.body).toBe(bodies[1]?.body);
  expect(await sent()).toBe(10);
  await expectEachOnce(first, second, 10);
});

it('SINK-4: sends the rest when the app stops in the middle of a send', async () => {
  const { first, second, sent } = await addTen(110);
  team.network.on(SEND, (_, pass) => pass());
  team.network.on(SEND, noConnection);
  expect((await first.sync()).code).toBe('failed');
  expect(await sent()).toBe(100);
  const { database } = first.context;
  const opened = { ...first.context, database: { ...database } };
  expect(await syncNow(opened)).toEqual({ code: 'done' });
  await mustSync(second);

  expect(await sent()).toBe(110);
  await expectEachOnce(first, second, 110);
});

it('SINK-4: joins the running sync when the user starts it two times', async () => {
  const { first, second, sent } = await addTen();
  const outcomes = await Promise.all([first.sync(), first.sync(), first.sync()]);
  expect(outcomes).toEqual([{ code: 'done' }, { code: 'done' }, { code: 'done' }]);
  await mustSync(second);

  expect(await sent()).toBe(10);
  await expectEachOnce(first, second, 10);
});

it('SINK-4: keeps a change that the user makes while the app sends', async () => {
  const { first, second } = await addTen();
  const [record = ''] = (
    await first.context.database.all<{ id: string }>('SELECT id FROM records LIMIT 1')
  ).map(({ id }) => id);
  team.network.on(SEND, async (_, pass) => {
    await first.change(record, 9_000);
    return pass();
  });
  await mustSync(first, second);

  await expectEachOnce(first, second, 10);
  expect(await second.count(`records WHERE id = '${record}' AND abs(amount) = 900000`)).toBe(1);
});

it('SINK-4: a test server that is started again keeps the changes', async () => {
  const { first, second, sent } = await addTen();
  await team.server.pause();
  expect(await first.sync()).toMatchObject({ code: 'failed', reason: 'no_connection' });
  expect(await first.unsent()).toBe(10);
  await team.server.restart();
  await mustSync(first, second);
  expect(await sent()).toBe(10);
  await expectEachOnce(first, second, 10);
});
