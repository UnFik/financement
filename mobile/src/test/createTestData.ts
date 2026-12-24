import type { DataContext } from '@/data/context';
import { createDatabase } from '@/data/database/createDatabase';
import { migrations } from '@/data/migrations';
import { runMigrations } from '@/data/migrations/runMigrations';
import { createNodeDriver } from './nodeDriver';

export interface TestData extends DataContext {
  setNow(isoTime: string): void;
  setTimeZone(timeZone: string): void;
}

export async function createTestData(isoTime = '2026-12-21T09:00:00+07:00'): Promise<TestData> {
  const driver = createNodeDriver();
  await driver.execute('PRAGMA foreign_keys = ON');
  await runMigrations(driver, migrations);
  let now = Date.parse(isoTime);
  let timeZone = 'Asia/Jakarta';
  let idCount = 0;
  return {
    database: createDatabase(driver),
    now: () => now,
    newId: () => {
      idCount += 1;
      return `00000000-0000-4000-8000-${String(idCount).padStart(12, '0')}`;
    },
    timeZone: () => timeZone,
    setNow: (time) => {
      now = Date.parse(time);
    },
    setTimeZone: (name) => {
      timeZone = name;
    },
  };
}
