import { createNodeDriver } from '@/test/nodeDriver';
import { createDatabase } from './createDatabase';
import type { Database, Sql } from './types';

const add = (sql: Sql, name: string) => sql.run('INSERT INTO items (name) VALUES (?)', [name]);
const pause = () => new Promise((resolve) => setTimeout(resolve, 5));

describe('createDatabase', () => {
  let database: Database;
  const names = async () => {
    const rows = await database.all<{ name: string }>('SELECT name FROM items ORDER BY id');
    return rows.map(({ name }) => name);
  };

  beforeEach(async () => {
    const driver = createNodeDriver();
    await driver.execute('CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE)');
    database = createDatabase(driver);
  });
  afterEach(() => database.close());

  it('reads one row, no row and the number of changes', async () => {
    expect(await add(database, 'a')).toEqual({ changes: 1 });
    expect(await database.first('SELECT name FROM items')).toEqual({ name: 'a' });
    expect(await database.first('SELECT name FROM items WHERE id = 9')).toBeNull();
  });

  it('does not mix two writes that start at the same time', async () => {
    const writeTwo = (first: string, second: string) =>
      database.write(async (sql) => {
        await add(sql, first);
        await pause();
        await add(sql, second);
      });
    await Promise.all([writeTwo('a1', 'a2'), writeTwo('b1', 'b2')]);
    expect(await names()).toEqual(['a1', 'a2', 'b1', 'b2']);
  });

  it('PRD 4.3: removes all statements of a write that fails, and continues', async () => {
    const failed = database.write(async (sql) => {
      await add(sql, 'a');
      throw new Error('stop');
    });
    const next = database.write((sql) => add(sql, 'b'));
    await expect(failed).rejects.toThrow('stop');
    await next;
    expect(await names()).toEqual(['b']);
  });

  it('makes a read wait until the write ends', async () => {
    const write = database.write(async (sql) => {
      await add(sql, 'a');
      await pause();
      await sql.run('DELETE FROM items');
    });
    expect(await names()).toEqual([]);
    await write;
  });

  it('runs a statement without await inside its own transaction', async () => {
    const failed = database.write(async (sql) => {
      const results = [add(sql, 'a'), add(sql, 'a'), add(sql, 'c')];
      await Promise.all(results);
    });
    await expect(failed).rejects.toThrow('UNIQUE');
    expect(await names()).toEqual([]);
  });

  it('refuses a statement after the end of the transaction', async () => {
    const late = await database.write(async (sql) => ({ sql }));
    await expect(add(late.sql, 'a')).rejects.toThrow('transaction_ended');
    expect(await names()).toEqual([]);
  });

  it('removes the write when the commit fails', async () => {
    await database.run('CREATE TABLE parents (id INTEGER PRIMARY KEY)');
    await database.run(
      'CREATE TABLE children (id INTEGER REFERENCES parents (id) DEFERRABLE INITIALLY DEFERRED)',
    );
    await database.run('PRAGMA foreign_keys = ON');
    await expect(
      database.write((sql) => sql.run('INSERT INTO children VALUES (1)')),
    ).rejects.toThrow('FOREIGN KEY');
    expect(await database.all('SELECT * FROM children')).toEqual([]);
    await add(database, 'after');
    expect(await names()).toEqual(['after']);
  });

  it('closes one time, also after two calls', async () => {
    await database.close();
    await database.close();
    await expect(names()).rejects.toThrow('not open');
  });
});
