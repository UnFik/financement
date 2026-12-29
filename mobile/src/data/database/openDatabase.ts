import { DomainError } from '@/domain/errors';
import { runMigrations } from '@/data/migrations/runMigrations';
import { createDatabase } from './createDatabase';
import { createQueue } from './queue';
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

export interface ReplaceOptions extends OpenOptions {
  keyStore: KeyStore & { remove(name: string): Promise<void> };
  deleteFile: (name: string) => Promise<void>;
}

export interface OpenedDatabase {
  database: Database;
  isEncrypted: boolean;
}

export type FillDatabase = (database: Database) => Promise<void>;

const FILE_NUMBER = 'database-file-number';
const FILES_TO_DELETE = 'database-files-to-delete';
const LARGEST_FILE_NUMBER = 1_000;
const KEY_PATTERN = /^[0-9a-f]{64}$/;
const NUMBER_PATTERN = /^[1-9]\d*$/;

const fileTurns = createQueue();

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

export const startNewDatabase = (options: OpenOptions): Promise<OpenedDatabase> =>
  fileTurns.add(() => changeFile(options, (others) => others));

export const replaceDatabase = (
  options: ReplaceOptions,
  fill?: FillDatabase,
): Promise<OpenedDatabase> =>
  fileTurns.add(() => changeFile(options, (others, old) => [...others, old], fill));

export const deleteOldFiles = (options: ReplaceOptions): Promise<void> =>
  fileTurns.add(() => deleteListedFiles(options));

async function deleteListedFiles({ keyStore, deleteFile }: ReplaceOptions): Promise<void> {
  const waiting = await readFilesToDelete(keyStore);
  const current = await readFileNumber(keyStore);
  const failed: number[] = [];
  for (const number of waiting.filter((it) => it !== current)) {
    try {
      await keyStore.remove(keyName(number));
      await deleteFile(fileName(number));
    } catch {
      failed.push(number);
    }
  }
  await saveFilesToDelete(keyStore, failed);
}

async function changeFile(
  options: OpenOptions,
  toDelete: (others: readonly number[], old: number) => readonly number[],
  fill?: FillDatabase,
): Promise<OpenedDatabase> {
  if (!(await hasEncryption(options.connect))) throw new DomainError('encryption_missing');
  const { connect, keyStore } = options;
  const old = await readFileNumber(keyStore);
  const others = (await readFilesToDelete(keyStore)).filter((it) => it !== old);
  let number = old + 1;
  while ((await readStore(keyStore, keyName(number))) || !(await isEmptyFile(connect, number))) {
    number += 1;
    if (number > LARGEST_FILE_NUMBER) throw new DomainError('database_unreadable');
  }
  const withNew = (numbers: readonly number[]) => [...numbers, number];
  if ((await readStore(keyStore, FILE_NUMBER)) === null) {
    await saveStore(keyStore, FILE_NUMBER, String(old));
  }
  await saveFilesToDelete(keyStore, withNew(others));
  const opened = await prepare(await openEncrypted(options, number), options.migrations, true);
  try {
    await fill?.(opened.database);
  } catch (error) {
    await opened.database.close();
    throw error;
  }
  const left = toDelete(others, old);
  try {
    await saveFilesToDelete(keyStore, withNew(left));
    await saveStore(keyStore, FILE_NUMBER, String(number));
  } catch (error) {
    await saveStore(keyStore, FILE_NUMBER, String(old)).catch(() => undefined);
    await saveFilesToDelete(keyStore, withNew(others)).catch(() => undefined);
    await opened.database.close();
    throw error;
  }
  await saveFilesToDelete(keyStore, left).catch(() => undefined);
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

async function readFilesToDelete(keyStore: KeyStore): Promise<number[]> {
  const saved = await readStore(keyStore, FILES_TO_DELETE);
  const current = await readStore(keyStore, FILE_NUMBER);
  if (current === null || !NUMBER_PATTERN.test(current)) return [];
  const numbers = (saved ?? '').split(',').map(Number);
  return numbers.filter((number) => Number.isInteger(number) && number > 0);
}

async function saveFilesToDelete(keyStore: KeyStore, numbers: readonly number[]): Promise<void> {
  const value = numbers.join(',');
  if (value === ((await readStore(keyStore, FILES_TO_DELETE)) ?? '')) return;
  await saveStore(keyStore, FILES_TO_DELETE, value);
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
