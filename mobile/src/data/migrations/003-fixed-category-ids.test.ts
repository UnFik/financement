import { randomUUID } from 'node:crypto';
import { builtInCategories } from '@/data/categories/builtInCategories';
import type { Driver } from '@/data/database/types';
import { createNodeDriver } from '@/test/nodeDriver';
import { migrations } from '.';
import { readVersion, runMigrations } from './runMigrations';

const tables = ['wallets', 'categories', 'records', 'record_parts', 'favorites', 'settings'];
const oldMigrations = migrations.slice(0, 2);
const newMigrations = migrations.slice(0, 3);
const idOf = (ids: readonly string[], key: string) =>
  ids[builtInCategories.findIndex((category) => category.key === key)] ?? '';

async function addOldData(driver: Driver, ids: readonly string[]) {
  const log = (entity: string, id: string, before: object | null, after: object) =>
    driver.run(
      `INSERT INTO change_log (entity, entity_id, changed_at, value_before, value_after)
       VALUES (?, ?, 1, ?, ?)`,
      [entity, id, before && JSON.stringify(before), JSON.stringify(after)],
    );
  await driver.execute(`
    INSERT INTO wallets
      (id, name, type, currency, opening_balance, opening_date, created_at, updated_at)
      VALUES ('cash', 'Tunai', 'cash', 'IDR', 0, '2026-12-21', 1, 1);
    INSERT INTO categories (id, type, name, icon, position, created_at, updated_at)
      VALUES ('own', 'expense', 'Olahraga', 'sport', 20, 1, 1);`);
  for (const [position, { type, key }] of builtInCategories.entries()) {
    const id = ids[position] ?? '';
    await driver.run(
      `INSERT INTO categories (id, type, built_in_key, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, 1)`,
      [id, type, key, position],
    );
    await log('category', id, null, { id, type, built_in_key: key });
  }
  const food = idOf(ids, 'food');
  const transport = idOf(ids, 'transport');
  const addRecord = (id: string, type: string, categoryId: string | null) =>
    driver.run(
      `INSERT INTO records
        (id, type, name, amount, currency, wallet_id, category_id, local_date, time_zone,
         created_at, updated_at)
       VALUES (?, ?, 'Contoh', 100, 'IDR', 'cash', ?, '2026-12-21', 'Asia/Jakarta', 1, 1)`,
      [id, type, categoryId],
    );
  await addRecord('coffee', 'expense', transport);
  await addRecord('salary', 'income', idOf(ids, 'salary'));
  await addRecord('sport', 'expense', 'own');
  await addRecord('split', 'expense', null);
  await driver.run(
    `INSERT INTO record_parts (record_id, category_id, amount, position)
     VALUES ('split', ?, 60, 0), ('split', ?, 40, 1)`,
    [food, transport],
  );
  await log('record', 'coffee', { category_id: food }, { category_id: transport });
  await log('record', 'split', null, {
    parts: [{ category_id: food }, { category_id: transport }],
  });
}

describe('fixed category ids', () => {
  let driver: Driver;
  const fixedIds = builtInCategories.map(({ id }) => id);
  const randomIds = builtInCategories.map(() => randomUUID());
  const readAll = async () => {
    const contents: Record<string, unknown> = {
      change_log: await driver.all(
        `SELECT id, entity, entity_id, changed_at, value_before, value_after FROM change_log
         ORDER BY id`,
      ),
    };
    for (const table of tables) {
      contents[table] = await driver.all(`SELECT * FROM ${table} ORDER BY rowid`);
    }
    return JSON.stringify(contents);
  };
  const withFixedIds = (contents: string) =>
    randomIds.reduce((text, id, index) => text.replaceAll(id, fixedIds[index] ?? ''), contents);

  beforeEach(async () => {
    driver = createNodeDriver();
    await runMigrations(driver, oldMigrations);
  });
  afterEach(() => driver.close());

  it('CAT-9: gives the fixed ids to a database with random ids, in all tables and the history', async () => {
    await addOldData(driver, randomIds);
    const before = await readAll();
    await runMigrations(driver, newMigrations);
    const after = await readAll();
    expect(after).toBe(withFixedIds(before));
    for (const id of randomIds) expect(after).not.toContain(id);
    expect(await driver.first('PRAGMA foreign_key_check')).toBeNull();
  });

  it('CAT-9: does not change a database that has the fixed ids', async () => {
    await addOldData(driver, fixedIds);
    const before = await readAll();
    await runMigrations(driver, newMigrations);
    expect(await readAll()).toBe(before);
  });

  it('CAT-9: gives each history row a different entry id', async () => {
    await addOldData(driver, fixedIds);
    await runMigrations(driver, newMigrations);
    const rows = await driver.all<{ entry_id: string }>('SELECT entry_id FROM change_log');
    expect(rows).toHaveLength(builtInCategories.length + 2);
    expect(new Set(rows.map(({ entry_id }) => entry_id)).size).toBe(rows.length);
    for (const { entry_id } of rows) {
      expect(entry_id).toMatch(/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
    }
    await expect(
      driver.run('UPDATE change_log SET entry_id = ?', [rows[0]?.entry_id ?? '']),
    ).rejects.toThrow('UNIQUE');
  });

  it.each(['DROP TABLE new_category_ids', 'CREATE UNIQUE INDEX change_log_by_entry'])(
    'CAT-9: changes nothing after a stop before "%s", and then completes',
    async (step) => {
      await addOldData(driver, randomIds);
      const before = await readAll();
      const source = migrations[2] ?? '';
      expect(source).toContain(step);
      const stopped = source.replace(step, `INSERT INTO missing VALUES (1); ${step}`);
      await expect(runMigrations(driver, [...oldMigrations, stopped])).rejects.toThrow(
        'migration_failed',
      );
      expect(await readVersion(driver)).toBe(2);
      expect(await readAll()).toBe(before);
      await runMigrations(driver, newMigrations);
      expect(await readAll()).toBe(withFixedIds(before));
    },
  );
});
