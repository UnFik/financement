import { DatabaseSync } from 'node:sqlite';
import { createNodeDriver } from '@/test/nodeDriver';
import { openDatabase, startNewDatabase, type OpenOptions } from './openDatabase';
import type { Driver } from './types';

interface File {
  connection: DatabaseSync;
  key: string | null;
}

const KEY_STATEMENT = /^PRAGMA key = "x'([0-9a-f]{64})'"$/;
const FILE = 'personal-finance-1.db';
const migrations = ['CREATE TABLE items (name TEXT)'];

function createPhone({ hasCipher = true, isKeyActive = true, isRelease = true } = {}) {
  const files = new Map<string, File>();
  const store = new Map<string, string>();
  const steps: string[] = [];
  let keyCount = 0;

  const connect = async (name: string): Promise<Driver> => {
    const isMemory = name === ':memory:';
    const file = files.get(name) ?? { connection: new DatabaseSync(':memory:'), key: null };
    if (!isMemory) files.set(name, file);
    const driver = createNodeDriver(file.connection);
    let key: string | null = null;
    const check = (source: string) => {
      steps.push(`${isMemory ? 'memory' : name}: ${source}`);
      if (!hasCipher) return;
      const isEmpty =
        file.connection.prepare('SELECT count(*) AS total FROM sqlite_master').get()?.total === 0;
      if (!isEmpty && file.key !== key) throw new Error('file is not a database');
      if (source.startsWith('CREATE')) file.key = key;
    };
    return {
      ...driver,
      execute: async (source) => {
        const match = KEY_STATEMENT.exec(source);
        if (match) {
          steps.push(`${name}: key`);
          key = match[1] ?? null;
          return;
        }
        check(source);
        await driver.execute(source);
      },
      first: async <Row>(source: string) => {
        if (source === 'PRAGMA cipher_version') {
          return (hasCipher ? { cipher_version: '4.6.1' } : null) as Row | null;
        }
        if (source === 'PRAGMA cipher_status') {
          steps.push(`${name}: status`);
          return { cipher_status: isKeyActive ? '1' : '0' } as Row;
        }
        check(source);
        return driver.first<Row>(source);
      },
      close: async () => undefined,
    };
  };

  const options: OpenOptions = {
    connect,
    isRelease,
    migrations,
    keyStore: {
      read: async (name) => store.get(name) ?? null,
      save: async (name, value) => {
        steps.push(`save ${name}`);
        store.set(name, value);
      },
    },
    newKey: async () => {
      keyCount += 1;
      return keyCount.toString(16).padStart(64, '0');
    },
  };
  return { files, options, steps, store };
}

async function addItem(options: OpenOptions) {
  const { database } = await openDatabase(options);
  await database.run("INSERT INTO items VALUES ('sample')");
}

describe('openDatabase', () => {
  it('AMAN-1: saves the key, sets it first, and then reads the file', async () => {
    const { options, steps } = createPhone();
    const { isEncrypted } = await openDatabase(options);
    expect(isEncrypted).toBe(true);
    const save = steps.indexOf('save database-key-1');
    expect(steps.slice(save, save + 4)).toEqual([
      'save database-key-1',
      `${FILE}: key`,
      `${FILE}: status`,
      `${FILE}: SELECT count(*) AS total FROM sqlite_master`,
    ]);
  });

  it('opens the same data again with the same key', async () => {
    const { options, store } = createPhone();
    await addItem(options);
    const key = store.get('database-key-1');
    const { database } = await openDatabase(options);
    expect(await database.all('SELECT name FROM items')).toEqual([{ name: 'sample' }]);
    expect(store.get('database-key-1')).toBe(key);
  });

  it('turns on the foreign keys', async () => {
    const { database } = await openDatabase(createPhone().options);
    expect(await database.first('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 });
  });

  it.each([
    ['is lost', (store: Map<string, string>) => store.clear(), undefined],
    [
      'is different',
      (store: Map<string, string>) => store.set('database-key-1', 'f'.repeat(64)),
      'f'.repeat(64),
    ],
    [
      'is damaged',
      (store: Map<string, string>) => store.set('database-key-1', "x'; DROP"),
      "x'; DROP",
    ],
  ])('stops and changes nothing when the key %s', async (_, change, after) => {
    const { files, options, store } = createPhone();
    await addItem(options);
    change(store);
    await expect(openDatabase(options)).rejects.toThrow('database_unreadable');
    expect([...files.keys()]).toEqual([FILE]);
    expect(store.get('database-key-1')).toBe(after);
    expect(files.get(FILE)?.connection.prepare('SELECT name FROM items').all()).toHaveLength(1);
  });

  it('AMAN-1: a release without encryption makes no file', async () => {
    const { files, options, store } = createPhone({ hasCipher: false });
    await expect(openDatabase(options)).rejects.toThrow('encryption_missing');
    expect(files.size + store.size).toBe(0);
  });

  it('AMAN-1: stops when the key is not active', async () => {
    const { options } = createPhone({ isKeyActive: false });
    await expect(openDatabase(options)).rejects.toThrow('encryption_missing');
  });

  it('a development build without encryption opens a different file and uses no key', async () => {
    const { files, options, store } = createPhone({ hasCipher: false, isRelease: false });
    expect((await openDatabase(options)).isEncrypted).toBe(false);
    expect([...files.keys()]).toEqual(['personal-finance-sample.db']);
    expect(store.size).toBe(0);
  });

  it('gives its own error when the key store does not work', async () => {
    const { files, options } = createPhone();
    options.keyStore.read = () => Promise.reject(new Error('locked'));
    await expect(openDatabase(options)).rejects.toThrow('key_store_unavailable');
    expect(files.size).toBe(0);
  });

  it('puts no key in the error', async () => {
    const { options, store } = createPhone();
    await addItem(options);
    const secret = 'a'.repeat(64);
    store.set('database-key-1', secret);
    const error = await openDatabase(options).catch((reason: Error) => reason);
    expect(JSON.stringify(error) + String(error)).not.toContain(secret);
  });
});

describe('startNewDatabase', () => {
  it('decision 62: starts with an empty file, keeps the old file, and stays on the new file', async () => {
    const { files, options, store } = createPhone();
    await addItem(options);
    store.clear();
    const { database } = await startNewDatabase(options);
    expect(await database.all('SELECT name FROM items')).toEqual([]);
    expect(files.get(FILE)?.connection.prepare('SELECT name FROM items').all()).toHaveLength(1);
    await addItem(options);
    expect([...files.keys()]).toEqual([FILE, 'personal-finance-2.db']);
  });

  it('does not use a file that has old data', async () => {
    const { files, options, store } = createPhone();
    await addItem(options);
    store.clear();
    await startNewDatabase(options);
    store.clear();
    await startNewDatabase(options);
    expect(store.get('database-file-number')).toBe('3');
    expect(files.size).toBe(3);
  });

  it('stays on the old file when the new file cannot open', async () => {
    const { options, store } = createPhone();
    await addItem(options);
    await expect(startNewDatabase({ ...options, migrations: ['broken'] })).rejects.toThrow(
      'migration_failed',
    );
    expect(store.has('database-file-number')).toBe(false);
  });
});
