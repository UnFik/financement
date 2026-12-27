import type { Driver } from '@/data/database/types';
import { createNodeDriver } from '@/test/nodeDriver';
import { readVersion, runMigrations } from './runMigrations';

const first = 'CREATE TABLE first (id INTEGER); INSERT INTO first VALUES (1);';
const second = 'CREATE TABLE second (id INTEGER); INSERT INTO first VALUES (2);';
const broken = 'CREATE TABLE third (id INTEGER); INSERT INTO missing VALUES (1);';

describe('runMigrations', () => {
  let driver: Driver;
  const tables = async () => {
    const rows = await driver.all<{ name: string }>('SELECT name FROM sqlite_master ORDER BY name');
    return rows.map(({ name }) => name);
  };

  beforeEach(() => {
    driver = createNodeDriver();
  });
  afterEach(() => driver.close());

  it('runs each migration one time', async () => {
    await runMigrations(driver, [first]);
    await runMigrations(driver, [first, second]);
    await runMigrations(driver, [first, second]);
    expect(await readVersion(driver)).toBe(2);
    expect(await driver.all('SELECT id FROM first')).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it('changes nothing when a migration fails, and keeps the earlier migrations', async () => {
    await expect(runMigrations(driver, [first, broken])).rejects.toThrow('migration_failed');
    expect(await readVersion(driver)).toBe(1);
    expect(await tables()).toEqual(['first']);
  });

  it('refuses a database of a newer app and changes nothing', async () => {
    await runMigrations(driver, [first, second]);
    await expect(runMigrations(driver, [first])).rejects.toThrow('database_newer');
    expect(await readVersion(driver)).toBe(2);
  });

  describe('with references', () => {
    const parents = `
      CREATE TABLE parents (id INTEGER PRIMARY KEY);
      CREATE TABLE children (parent_id INTEGER REFERENCES parents (id) ON DELETE CASCADE);
      INSERT INTO parents VALUES (1);
      INSERT INTO children VALUES (1);`;
    const makeAgain = `
      CREATE TABLE new_parents (id INTEGER PRIMARY KEY, name TEXT);
      INSERT INTO new_parents (id) SELECT id FROM parents;
      DROP TABLE parents;
      ALTER TABLE new_parents RENAME TO parents;`;
    const children = () => driver.all('SELECT parent_id FROM children');

    it('CAT-9: keeps the rows that refer to a table that a migration makes again', async () => {
      await runMigrations(driver, [parents]);
      await runMigrations(driver, [parents, makeAgain]);
      expect(await children()).toEqual([{ parent_id: 1 }]);
      await driver.execute('DELETE FROM parents');
      expect(await children()).toEqual([]);
    });

    it('CAT-9: refuses a migration that breaks a reference and changes nothing', async () => {
      const breaking = 'DELETE FROM parents;';
      await expect(runMigrations(driver, [parents, breaking])).rejects.toThrow('migration_failed');
      expect(await readVersion(driver)).toBe(1);
      expect(await driver.all('SELECT id FROM parents')).toEqual([{ id: 1 }]);
      expect(await driver.first('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 });
    });
  });
});
