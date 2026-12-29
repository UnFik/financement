import { DomainError } from '@/domain/errors';
import { createQueue } from './queue';
import type { Database, Driver, Sql } from './types';

function openTransaction(driver: Driver) {
  const queue = createQueue();
  let isOpen = true;
  const add = <Result>(task: () => Promise<Result>) =>
    isOpen ? queue.add(task) : Promise.reject(new DomainError('transaction_ended'));
  const sql: Sql = {
    run: (source, params) => add(() => driver.run(source, params)),
    first: (source, params) => add(() => driver.first(source, params)),
    all: (source, params) => add(() => driver.all(source, params)),
  };
  const end = () => {
    isOpen = false;
    return queue.idle();
  };
  return { sql, end };
}

export async function runTransaction<Result>(
  driver: Driver,
  task: (sql: Sql) => Promise<Result>,
): Promise<Result> {
  await driver.execute('BEGIN IMMEDIATE');
  const { sql, end } = openTransaction(driver);
  try {
    const result = await task(sql);
    await end();
    await driver.execute('COMMIT');
    return result;
  } catch (error) {
    await end();
    await driver.execute('ROLLBACK').catch(() => undefined);
    throw error;
  }
}

export function createDatabase(driver: Driver): Database {
  const queue = createQueue();
  let isClosed = false;
  const close = async () => {
    if (isClosed) return;
    await driver.close();
    isClosed = true;
  };
  return {
    run: (source, params) => queue.add(() => driver.run(source, params)),
    first: (source, params) => queue.add(() => driver.first(source, params)),
    all: (source, params) => queue.add(() => driver.all(source, params)),
    write: (task) => queue.add(() => runTransaction(driver, task)),
    close: () => queue.add(close),
  };
}
