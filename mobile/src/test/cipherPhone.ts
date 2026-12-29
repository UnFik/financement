import { DatabaseSync } from 'node:sqlite';
import type { ReplaceOptions } from '@/data/database/openDatabase';
import type { Driver } from '@/data/database/types';
import { createNodeDriver } from './nodeDriver';

interface File {
  connection: DatabaseSync;
  key: string | null;
  openCount: number;
}

const KEY_STATEMENT = /^PRAGMA key = "x'([0-9a-f]{64})'"$/;

export interface Failure {
  readonly step: number;
  readonly when: 'before' | 'after';
  readonly isStop: boolean;
}

export function createCipherPhone(migrations: readonly string[]) {
  const files = new Map<string, File>();
  const store = new Map<string, string>();
  const steps: string[] = [];
  let failure: Failure | null = null;
  let keyCount = 0;

  const step = async <Result>(name: string, task: () => Result | Promise<Result>) => {
    steps.push(name);
    const isAt = failure?.step === steps.length;
    const isStopped = failure !== null && failure.isStop && steps.length > failure.step;
    if (isStopped || (isAt && failure?.when === 'before')) throw new Error('failed step');
    const result = await task();
    if (isAt) throw new Error('failed step');
    return result;
  };

  const connect = (name: string): Promise<Driver> =>
    step(`open ${name}`, () => {
      const isMemory = name === ':memory:';
      const file = files.get(name) ?? {
        connection: new DatabaseSync(':memory:'),
        key: null,
        openCount: 0,
      };
      if (!isMemory) files.set(name, file);
      file.openCount += 1;
      const driver = createNodeDriver(file.connection);
      let key: string | null = null;
      const check = () => {
        const isEmpty =
          file.connection.prepare('SELECT count(*) AS total FROM sqlite_master').get()?.total === 0;
        if (isEmpty) file.key = key;
        else if (file.key !== key) throw new Error('file is not a database');
      };
      const checked =
        <Args extends unknown[], Result>(work: (...args: Args) => Promise<Result>) =>
        (...args: Args) =>
          step(`${name} ${String(args[0]).trim().slice(0, 40)}`, () => {
            check();
            return work(...args);
          });
      return {
        execute: (source) => {
          const match = KEY_STATEMENT.exec(source);
          if (!match) return checked(driver.execute)(source);
          key = match[1] ?? null;
          return Promise.resolve();
        },
        run: checked(driver.run),
        all: checked(driver.all) as Driver['all'],
        first: async <Row>(source: string, params: Parameters<Driver['first']>[1] = []) => {
          if (source === 'PRAGMA cipher_version') return { cipher_version: '4.6.1' } as Row;
          if (source === 'PRAGMA cipher_status') return { cipher_status: '1' } as Row;
          return checked((text: string) => driver.first<Row>(text, params))(source);
        },
        close: () =>
          step(`close ${name}`, () => {
            file.openCount -= 1;
          }),
      };
    });

  const options: ReplaceOptions = {
    connect,
    isRelease: true,
    migrations,
    keyStore: {
      read: (name) => step(`read ${name}`, () => store.get(name) ?? null),
      save: (name, value) => step(`save ${name}`, () => void store.set(name, value)),
      remove: (name) => step(`remove ${name}`, () => void store.delete(name)),
    },
    deleteFile: (name) =>
      step(`delete ${name}`, () => {
        if (files.get(name)?.openCount) throw new Error('file is open');
        files.delete(name);
      }),
    newKey: async () => {
      keyCount += 1;
      return keyCount.toString(16).padStart(64, '0');
    },
  };

  return {
    files,
    options,
    steps,
    store,
    failAt(value: Failure | null) {
      steps.length = 0;
      failure = value;
    },
    restart() {
      failure = null;
      steps.length = 0;
      for (const file of files.values()) {
        if (file.connection.isTransaction) file.connection.exec('ROLLBACK');
        file.openCount = 0;
      }
    },
  };
}
