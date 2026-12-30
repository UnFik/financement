import { randomUUID } from 'node:crypto';
import { builtInCategories } from '@/data/categories/builtInCategories';
import type { Driver } from '@/data/database/types';
import { createNodeDriver } from '@/test/nodeDriver';
import { migrations } from '.';
import { budgetTables } from './006-budgets';
import { readVersion, runMigrations } from './runMigrations';

const upToBudgets = migrations.slice(0, 6);
const newTables = ['limits', 'limit_moves', 'start_day', 'refunds', 'budget_warnings'];
const newTypes = ['limit', 'move', 'start_day', 'refund', 'warning'];
const statements = budgetTables
  .split(/;\s*\n/)
  .map((statement) => statement.trim())
  .filter(Boolean);

type Contents = Record<string, readonly object[]>;

async function readContents(driver: Driver): Promise<Contents> {
  const tables = await driver.all<{ name: string }>(
    "SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name",
  );
  const contents: Contents = {};
  for (const { name } of tables) {
    contents[name] = await driver.all(`SELECT * FROM ${name} ORDER BY rowid`);
  }
  return contents;
}

const indexNames = async (driver: Driver) =>
  (
    await driver.all<{ name: string }>(
      "SELECT name FROM sqlite_schema WHERE type = 'index' AND sql IS NOT NULL ORDER BY name",
    )
  ).map(({ name }) => name);

async function addStageOneData(driver: Driver) {
  await driver.execute(`
    INSERT INTO wallets
      (id, name, type, currency, opening_balance, opening_date, created_at, updated_at)
      VALUES ('cash', 'Tunai', 'cash', 'IDR', 50000, '2026-12-01', 1, 1),
             ('bank', 'Tabungan', 'bank', 'IDR', 900000, '2026-12-01', 2, 2);
    INSERT INTO categories (id, type, name, icon, position, archived_at, created_at, updated_at)
      VALUES ('own', 'expense', 'Olahraga', 'sport', 20, NULL, 1, 1),
             ('old', 'expense', 'Lama', 'sport', 21, 2, 1, 2);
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
       transfer_id, local_date, time_zone, created_at, updated_at, deleted_at, deleted_date,
       recorded_balance, real_balance)
      VALUES
      ('sport', 'expense', 'Kolam renang', 10000, 'IDR', 'cash', NULL, 'own', NULL,
       '2026-12-21', 'Asia/Jakarta', 1, 1, NULL, NULL, NULL, NULL),
      ('transfer', 'transfer', 'Tarik tunai', 20000, 'IDR', 'bank', 'cash', NULL, NULL,
       '2026-12-21', 'Asia/Jakarta', 2, 2, NULL, NULL, NULL, NULL),
      ('fee', 'expense', NULL, 2500, 'IDR', 'bank', NULL, 'own', 'transfer',
       '2026-12-21', 'Asia/Jakarta', 2, 2, NULL, NULL, NULL, NULL),
      ('gone', 'expense', 'Parkir', 500, 'IDR', 'cash', NULL, 'own', NULL,
       '2026-12-21', 'Asia/Jakarta', 2, 2, 3, '2026-12-22', NULL, NULL),
      ('split', 'expense', 'Belanja', 30000, 'IDR', 'cash', NULL, NULL, NULL,
       '2026-12-21', 'Asia/Jakarta', 3, 3, NULL, NULL, NULL, NULL),
      ('fix', 'adjustment', NULL, -4000, 'IDR', 'cash', NULL, NULL, NULL,
       '2026-12-21', 'Asia/Jakarta', 4, 4, NULL, NULL, 40000, 36000);
    INSERT INTO record_parts (record_id, category_id, amount, position)
      VALUES ('split', 'own', 30000, 1);
    INSERT INTO change_log (id, entity, entity_id, changed_at, value_before, value_after) VALUES
      (3, 'record', 'sport', 1, NULL, '{"id":"sport","transfer_id":null}'),
      (7, 'record', 'fee', 2, NULL, '{"id":"fee","transfer_id":"transfer"}'),
      (9, 'wallet', 'cash', 2, '{"name":"Uang"}', '{"name":"Tunai"}'),
      (12, 'favorite', 'coffee', 2, '{"name":"Kopi"}', NULL);
    DELETE FROM change_log WHERE id = 12;`);
}

const addStageTwoData = (driver: Driver) =>
  driver.execute(`
    INSERT INTO account (id, account_id, email, email_proved, session)
      VALUES (1, 'account', 'contoh@example.com', 1, 'sample-session');
    INSERT INTO sync_state
      (id, state, copy_id, phone_id, phone_name, sign_secret, box_secret, code, is_joined)
      VALUES (1, 'active', 'copy', 'phone-a', 'HP A', 'sample', 'sample', 'sample', 1);
    INSERT INTO sync_outbox (type, item_id, queued_at, is_complete, is_too_large)
      VALUES ('record', 'sport', 5, 0, 0), ('wallet', 'cash', 6, 1, 0),
             ('record', 'split', 7, 0, 1);
    INSERT INTO sync_versions
      (change_id, type, item_id, phone_id, number, place, parents, kind, content)
      VALUES ('a', 'record', 'sport', 'phone-a', 1, 1, '[]', 'kept', '{}'),
             ('b', 'record', 'sport', 'phone-b', 1, 2, '[]', 'kept', '{}');`);

const installed = {
  'v0.1.0': async (driver: Driver) => {
    await runMigrations(driver, migrations.slice(0, 2));
    await addStageOneData(driver);
    await runMigrations(driver, migrations.slice(0, 5));
  },
  'stage 2': async (driver: Driver) => {
    await runMigrations(driver, migrations.slice(0, 5));
    await addStageOneData(driver);
    await addStageTwoData(driver);
  },
};

const stopAfter = (driver: Driver, count: number): Driver => ({
  ...driver,
  execute: async (source) => {
    if (source !== budgetTables) return driver.execute(source);
    for (const statement of statements.slice(0, count)) await driver.execute(statement);
    throw new Error('disk I/O error');
  },
});

describe.each(Object.entries(installed))('budget tables on an app of %s', (_name, install) => {
  let driver: Driver;

  beforeEach(async () => {
    driver = createNodeDriver();
    await install(driver);
  });
  afterEach(() => driver.close());

  it('CAT-9: keeps each row, index and history number and adds empty tables', async () => {
    const before = await readContents(driver);
    const indexes = await indexNames(driver);
    await runMigrations(driver, upToBudgets);
    const after = await readContents(driver);
    for (const [table, rows] of Object.entries(before)) {
      expect({ table, rows: after[table] }).toEqual({ table, rows });
    }
    for (const table of newTables) expect(after[table]).toEqual([]);
    expect(await indexNames(driver)).toEqual(expect.arrayContaining(indexes));
    expect(Object.keys(after).filter((table) => table.startsWith('new_'))).toEqual([]);
    expect(await readVersion(driver)).toBe(6);
    expect(await driver.all('PRAGMA integrity_check')).toEqual([{ integrity_check: 'ok' }]);

    await driver.execute(`INSERT INTO change_log (entity, entity_id, changed_at, value_after)
      VALUES ('limit', 'sample', 9, '{}')`);
    expect(await driver.first('SELECT MAX(id) AS id FROM change_log')).toEqual({ id: 13 });
    for (const type of newTypes) {
      await driver.run('INSERT INTO sync_outbox (type, item_id, queued_at) VALUES (?, ?, 1)', [
        type,
        'sample',
      ]);
    }
  });

  it.each(statements.map((_, count) => count).concat(statements.length))(
    'CAT-9: changes nothing after a stop after %i statements, and then completes',
    async (count) => {
      const before = await readContents(driver);
      await expect(runMigrations(stopAfter(driver, count), upToBudgets)).rejects.toThrow(
        'migration_failed',
      );
      expect(await readContents(driver)).toEqual(before);
      expect(await readVersion(driver)).toBe(5);
      await runMigrations(driver, upToBudgets);
      const after = await readContents(driver);
      expect(await readVersion(driver)).toBe(6);
      expect(after.records).toEqual(before.records);
      expect(after.change_log).toEqual(before.change_log);
      expect(after.sync_outbox).toEqual(before.sync_outbox);
    },
  );
});

describe('records that are present', () => {
  it('Q-3: keeps a deleted expense while it has a refund that is not deleted', async () => {
    const driver = createNodeDriver();
    await installed['stage 2'](driver);
    await runMigrations(driver, upToBudgets);
    const ids = async () =>
      (await driver.all<{ id: string }>('SELECT id FROM present_records ORDER BY id')).map(
        ({ id }) => id,
      );
    await driver.execute(`INSERT INTO refunds
      (id, expense_id, amount, local_date, time_zone, created_at, updated_at)
      VALUES ('back', 'gone', 200, '2026-12-22', 'Asia/Jakarta', 4, 4)`);
    expect(await ids()).toEqual(['fee', 'fix', 'gone', 'split', 'sport', 'transfer']);
    await driver.execute("UPDATE refunds SET deleted_at = 5, deleted_date = '2026-12-23'");
    expect(await ids()).toEqual(['fee', 'fix', 'split', 'sport', 'transfer']);
    await driver.close();
  });
});
