import { randomUUID } from 'node:crypto';
import { builtInCategories } from '@/data/categories/builtInCategories';
import type { Driver } from '@/data/database/types';
import { createNodeDriver } from '@/test/nodeDriver';
import { migrations } from '.';
import { runMigrations } from './runMigrations';

const syncTables = [
  'sync_state',
  'sync_keys',
  'sync_list',
  'sync_outbox',
  'sync_sent',
  'sync_sends',
  'sync_chain',
  'sync_versions',
  'sync_closed',
  'sync_ends',
  'sync_phones',
  'sync_inbox',
  'sync_problems',
  'sync_notices',
  'sync_sign_outs',
];
const versionOneTables = [
  'wallets',
  'categories',
  'records',
  'record_parts',
  'favorites',
  'settings',
  'change_log',
];

async function addVersionOneData(driver: Driver) {
  await driver.execute(`
    INSERT INTO wallets
      (id, name, type, currency, opening_balance, opening_date, created_at, updated_at)
      VALUES ('cash', 'Tunai', 'cash', 'IDR', 50000, '2026-12-21', 1, 1),
             ('bank', 'Tabungan', 'bank', 'IDR', 900000, '2026-12-20', 2, 2);
    INSERT INTO categories (id, type, name, icon, position, created_at, updated_at)
      VALUES ('own', 'expense', 'Olahraga', 'sport', 20, 1, 1);
    INSERT INTO favorites (id, record_type, name, created_at, updated_at, last_used_at)
      VALUES ('coffee', 'expense', 'Kopi', 1, 1, 1);
    INSERT INTO settings (key, value) VALUES ('introduction', 'done');`);
  for (const [position, { type, key }] of builtInCategories.entries()) {
    await driver.run(
      `INSERT INTO categories (id, type, built_in_key, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, 1)`,
      [randomUUID(), type, key, position],
    );
  }
  await driver.execute(`
    INSERT INTO records
      (id, type, name, amount, currency, wallet_id, destination_wallet_id, category_id,
       transfer_id, local_date, time_zone, created_at, updated_at, deleted_at, deleted_date)
      VALUES
      ('sport', 'expense', 'Kolam renang', 100, 'IDR', 'cash', NULL, 'own', NULL,
       '2026-12-21', 'Asia/Jakarta', 1, 1, NULL, NULL),
      ('move', 'transfer', 'Tarik tunai', 200, 'IDR', 'bank', 'cash', NULL, NULL,
       '2026-12-21', 'Asia/Jakarta', 2, 2, 3, '2026-12-22'),
      ('split', 'expense', 'Belanja', 300, 'IDR', 'cash', NULL, NULL, NULL,
       '2026-12-21', 'Asia/Jakarta', 3, 3, NULL, NULL);
    INSERT INTO record_parts (record_id, category_id, amount, position)
      VALUES ('split', 'own', 300, 1);
    INSERT INTO change_log (entity, entity_id, changed_at, value_before, value_after)
      VALUES ('record', 'sport', 1, NULL, '{"id":"sport","transfer_id":null}');`);
}

describe('sync tables', () => {
  let driver: Driver;
  const readVersionOne = async () => {
    const contents: Record<string, readonly object[]> = {};
    for (const table of versionOneTables) {
      contents[table] = await driver.all(`SELECT * FROM ${table} ORDER BY rowid`);
    }
    return contents;
  };
  const tableNames = async () =>
    (
      await driver.all<{ name: string }>(
        "SELECT name FROM sqlite_schema WHERE type = 'table' AND name LIKE 'sync_%'",
      )
    ).map(({ name }) => name);

  beforeEach(() => {
    driver = createNodeDriver();
  });
  afterEach(() => driver.close());

  it('CAT-9: gives the tables to an installed v0.1.0 without loss', async () => {
    await runMigrations(driver, migrations.slice(0, 2));
    await addVersionOneData(driver);
    await runMigrations(driver, migrations.slice(0, 4));
    const before = await readVersionOne();
    await runMigrations(driver, migrations);
    expect((await tableNames()).sort()).toEqual([...syncTables].sort());
    const after = await readVersionOne();
    for (const table of versionOneTables) {
      expect(before[table]?.length).toBeGreaterThan(0);
      expect(after[table]).toEqual(
        before[table]?.map((row) => expect.objectContaining(row) as object),
      );
    }
    for (const table of syncTables) {
      expect(await driver.all(`SELECT * FROM ${table}`)).toEqual([]);
    }
  });

  it('CAT-9: changes nothing after a stop in the middle, and then completes', async () => {
    await runMigrations(driver, migrations.slice(0, 2));
    await addVersionOneData(driver);
    await runMigrations(driver, migrations.slice(0, 4));
    const before = await readVersionOne();
    const stopped: Driver = {
      ...driver,
      execute: (source) =>
        source.includes('CREATE TABLE sync_state')
          ? driver
              .execute(source.slice(0, source.indexOf('ALTER TABLE favorites')))
              .then(() => Promise.reject(new Error('disk I/O error')))
          : driver.execute(source),
    };
    await expect(runMigrations(stopped, migrations)).rejects.toThrow('migration_failed');
    expect(await tableNames()).toEqual([]);
    expect(await readVersionOne()).toEqual(before);
    await runMigrations(driver, migrations);
    expect(await tableNames()).toHaveLength(syncTables.length);
  });
});
