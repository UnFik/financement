import { migrations } from '@/data/migrations';
import { runMigrations } from '@/data/migrations/runMigrations';
import * as nodeDriver from '@/test/nodeDriver';
import {
  answer,
  budgetPair,
  decisionsOf,
  limitsOf,
  setLimit,
  syncInOrder,
} from '@/test/sync/budgets';
import { expectEqual } from '@/test/sync/changesOnServer';
import { mustSync, startTeam } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));
jest.mock('@/data/migrations', () => {
  const actual =
    jest.requireActual<typeof import('@/data/migrations')>('@/data/migrations').migrations;
  return { migrations: actual.slice(0, 6), allMigrations: actual };
});

const { allMigrations } = jest.requireMock<{ allMigrations: readonly string[] }>(
  '@/data/migrations',
);
const create = nodeDriver.createNodeDriver;
const drivers: ReturnType<typeof create>[] = [];
jest.spyOn(nodeDriver, 'createNodeDriver').mockImplementation((connection) => {
  const driver = create(connection);
  drivers.push(driver);
  return driver;
});

const team = startTeam();

it('CAT-9: an update from stage 3 keeps the unsent changes and the limit that waits', async () => {
  expect(migrations).toHaveLength(6);
  const { first, second, wallet } = await budgetPair(team);
  const driver = drivers[0]!;
  await setLimit(first, 'food', 3_000_000);
  await setLimit(second, 'food', 2_300_000);
  await syncInOrder(second, first);
  const waiting = await decisionsOf(first);
  expect(waiting).toHaveLength(1);

  team.network.goOffline();
  const added = [
    await first.spend(wallet, 'Roti', 1_000),
    await first.spend(wallet, 'Susu', 2_000),
    await first.spend(wallet, 'Teh', 3_000),
  ];
  const unsent = await first.unsent();
  const limits = await limitsOf(first);

  await runMigrations(driver, allMigrations);

  expect(await first.unsent()).toBe(unsent);
  expect(await limitsOf(first)).toEqual(limits);
  expect(await decisionsOf(first)).toEqual(waiting);
  team.network.goOnline();
  await mustSync(first, second);

  expect(await first.state()).toBe('active');
  expect(await first.unsent()).toBe(0);
  for (const phone of [first, second]) {
    for (const record of added) expect(await phone.count(`records WHERE id = '${record}'`)).toBe(1);
    expect(await decisionsOf(phone)).toHaveLength(1);
  }
  expect(await answer(first, '3000000')).toMatchObject({ result: 'saved' });
  await mustSync(first, second);
  await expectEqual(first, second);
});
