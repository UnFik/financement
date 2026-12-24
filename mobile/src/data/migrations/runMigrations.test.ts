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
});
