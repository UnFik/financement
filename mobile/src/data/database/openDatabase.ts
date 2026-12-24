import { DomainError } from '@/domain/errors';
import { runMigrations } from '@/data/migrations/runMigrations';
import { createDatabase } from './createDatabase';
import type { Connect, Database, Driver } from './types';

export interface KeyStore {
  read(name: string): Promise<string | null>;
  save(name: string, value: string): Promise<void>;
}

export interface OpenOptions {
  connect: Connect;
  isRelease: boolean;
  keyStore: KeyStore;
  migrations: readonly string[];
  newKey: () => Promise<string>;
}

export interface OpenedDatabase {
  database: Database;
  isEncrypted: boolean;
}

const FILE_NUMBER = 'database-file-number';
const LARGEST_FILE_NUMBER = 1_000;
const KEY_PATTERN = /^[0-9a-f]{64}$/;

const fileName = (number: number) => `personal-finance-${number}.db`;
const keyName = (number: number) => `database-key-${number}`;

export async function openDatabase(options: OpenOptions): Promise<OpenedDatabase> {
  if (await hasEncryption(options.connect)) {
    const driver = await openEncrypted(options, await readFileNumber(options.keyStore));
    return prepare(driver, options.migrations, true);
  }
  if (options.isRelease) throw new DomainError('encryption_missing');
  const driver = await unreadableOnError(() => options.connect('personal-finance-sample.db'));
  return prepare(driver, options.migrations, false);
}

export async function startNewDatabase(options: OpenOptions): Promise<OpenedDatabase> {
  if (!(await hasEncryption(options.connect))) throw new DomainError('encryption_missing');
  const { connect, keyStore } = options;
  let number = (await readFileNumber(keyStore)) + 1;
  while ((await readStore(keyStore, keyName(number))) || !(await isEmptyFile(connect, number))) {
    number += 1;
    if (number > LARGEST_FILE_NUMBER) throw new DomainError('database_unreadable');
  }
  const opened = await prepare(await openEncrypted(options, number), options.migrations, true);
  try {
    await saveStore(keyStore, FILE_NUMBER, String(number));
  } catch (error) {
    await opened.database.close();
    throw error;
  }
  return opened;
}

async function hasEncryption(connect: Connect): Promise<boolean> {
  const driver = await unreadableOnError(() => connect(':memory:'));
  try {
    const row = await driver.first<{ cipher_version: string }>('PRAGMA cipher_version');
    return Boolean(row?.cipher_version);
  } finally {
    await driver.close();
  }
}

async function openEncrypted(options: OpenOptions, number: number): Promise<Driver> {
  const key = await readOrMakeKey(options, number);
  const driver = await unreadableOnError(() => options.connect(fileName(number)));
  try {
    await driver.execute(`PRAGMA key = "x'${key}'"`);
    const row = await driver.first<{ cipher_status: string | number }>('PRAGMA cipher_status');
    if (Number(row?.cipher_status) !== 1) throw new DomainError('encryption_missing');
    await countTables(driver);
    return driver;
  } catch (error) {
    await driver.close();
    if (error instanceof DomainError) throw error;
    throw new DomainError('database_unreadable');
  }
}

async function readOrMakeKey({ connect, keyStore, newKey }: OpenOptions, number: number) {
  const saved = await readStore(keyStore, keyName(number));
  if (saved !== null) {
    if (!KEY_PATTERN.test(saved)) throw new DomainError('database_unreadable');
    return saved;
  }
  if (!(await isEmptyFile(connect, number))) throw new DomainError('database_unreadable');
  const key = await newKey();
  if (!KEY_PATTERN.test(key)) throw new DomainError('key_store_unavailable');
  await saveStore(keyStore, keyName(number), key);
  return key;
}

async function isEmptyFile(connect: Connect, number: number): Promise<boolean> {
  const driver = await unreadableOnError(() => connect(fileName(number)));
  try {
    return (await countTables(driver)) === 0;
  } catch {
    return false;
  } finally {
    await driver.close();
  }
}

async function countTables(driver: Driver): Promise<number> {
  const row = await driver.first<{ total: number }>('SELECT count(*) AS total FROM sqlite_master');
  return row?.total ?? 0;
}

async function prepare(
  driver: Driver,
  migrations: readonly string[],
  isEncrypted: boolean,
): Promise<OpenedDatabase> {
  try {
    await driver.execute('PRAGMA foreign_keys = ON');
    await runMigrations(driver, migrations);
    return { database: createDatabase(driver), isEncrypted };
  } catch (error) {
    await driver.close();
    if (error instanceof DomainError) throw error;
    throw new DomainError('database_unreadable');
  }
}

async function readFileNumber(keyStore: KeyStore): Promise<number> {
  const saved = await readStore(keyStore, FILE_NUMBER);
  return saved === null ? 1 : Number(saved);
}

async function readStore(keyStore: KeyStore, name: string): Promise<string | null> {
  try {
    return await keyStore.read(name);
  } catch {
    throw new DomainError('key_store_unavailable');
  }
}

async function saveStore(keyStore: KeyStore, name: string, value: string): Promise<void> {
  try {
    await keyStore.save(name, value);
  } catch {
    throw new DomainError('key_store_unavailable');
  }
}

async function unreadableOnError<Result>(task: () => Promise<Result>): Promise<Result> {
  try {
    return await task();
  } catch {
    throw new DomainError('database_unreadable');
  }
}
