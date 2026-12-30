import { migrations } from '@/data/migrations';
import { runMigrations } from '@/data/migrations/runMigrations';
import { createNodeDriver } from '@/test/nodeDriver';
import * as nodeDriver from '@/test/nodeDriver';
import { expectEqual } from '@/test/sync/changesOnServer';
import { mustSync, startTeam } from '@/test/sync/phones';
import { amountOf, phonesWithRecord } from '@/test/sync/questions';
import { listQuestionItems } from './questions';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));
jest.mock('@/data/migrations', () => {
  const actual =
    jest.requireActual<typeof import('@/data/migrations')>('@/data/migrations').migrations;
  const standIns = `
    CREATE VIEW present_records AS SELECT * FROM records WHERE deleted_at IS NULL;
    CREATE VIEW listed_records AS SELECT * FROM present_records;
    CREATE TABLE bills (id TEXT, made_category INTEGER);
    CREATE TABLE routines (id TEXT);
    CREATE TABLE bill_dues (id TEXT, bill_id TEXT, due_key TEXT, is_skipped INTEGER);
    CREATE TABLE routine_periods (id TEXT, routine_id TEXT, period_key TEXT, is_skipped INTEGER);
    ALTER TABLE categories ADD COLUMN auto_archived INTEGER NOT NULL DEFAULT 0;
    CREATE TABLE bill_payments (id TEXT, bill_id TEXT, due_key TEXT, record_id TEXT, total INTEGER,
      is_counted INTEGER, due_date TEXT);
    CREATE TABLE refunds (id TEXT, expense_id TEXT, category_id TEXT, amount INTEGER,
      local_date TEXT, created_at INTEGER, is_counted INTEGER, deleted_at INTEGER);
    CREATE TABLE limits (id TEXT, created_at INTEGER);
    CREATE TABLE limit_moves (id TEXT, created_at INTEGER);
    CREATE TABLE start_day (id TEXT, changes TEXT, steps TEXT);
    CREATE TABLE budget_warnings (id TEXT);`;
  return {
    migrations: [...actual.slice(0, 4), `${actual[4]}\n${standIns}`],
    allMigrations: actual,
  };
});

const { allMigrations } = jest.requireMock<{ allMigrations: readonly string[] }>(
  '@/data/migrations',
);
const create = createNodeDriver;
const drivers: ReturnType<typeof createNodeDriver>[] = [];
jest.spyOn(nodeDriver, 'createNodeDriver').mockImplementation((connection) => {
  const driver = create(connection);
  drivers.push(driver);
  return driver;
});

const team = startTeam();

it('CAT-9: an update from stage 2 keeps the unsent changes and the open question', async () => {
  expect(migrations).toHaveLength(5);
  const { first, second, wallet, id } = await phonesWithRecord(team, 'Kopi', 20_000);
  const driver = drivers[0]!;
  await first.change(id, 25_000);
  await second.change(id, 30_000);
  await mustSync(second, first);
  expect(await listQuestionItems(first.context)).toEqual([{ type: 'record', id }]);

  team.network.goOffline();
  const added = [
    await first.spend(wallet, 'Roti', 1_000),
    await first.spend(wallet, 'Susu', 2_000),
    await first.spend(wallet, 'Teh', 3_000),
  ];
  expect(await first.unsent()).toBe(3);
  await driver.execute(
    `ALTER TABLE categories DROP COLUMN auto_archived; DROP VIEW listed_records; DROP VIEW present_records; DROP TABLE bill_payments; DROP TABLE bills; DROP TABLE routines; DROP TABLE bill_dues; DROP TABLE routine_periods;
     DROP TABLE refunds; DROP TABLE limits;
     DROP TABLE limit_moves; DROP TABLE start_day; DROP TABLE budget_warnings;`,
  );
  await runMigrations(driver, allMigrations);
  expect(await first.unsent()).toBe(3);

  team.network.goOnline();
  await mustSync(first, second);

  expect(await first.state()).toBe('active');
  expect(await first.unsent()).toBe(0);
  for (const phone of [first, second]) {
    for (const record of added) expect(await phone.count(`records WHERE id = '${record}'`)).toBe(1);
    expect(await listQuestionItems(phone.context)).toEqual([{ type: 'record', id }]);
    expect(await amountOf(phone, id)).toBe(30_000);
  }
  await expectEqual(first, second);
});
