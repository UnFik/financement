import { DomainError } from '@/domain/errors';
import { runTransaction } from '@/data/database/createDatabase';
import type { Driver } from '@/data/database/types';

export async function readVersion(driver: Pick<Driver, 'first'>): Promise<number> {
  const row = await driver.first<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

export async function runMigrations(driver: Driver, migrations: readonly string[]): Promise<void> {
  const current = await readVersion(driver);
  if (current > migrations.length) throw new DomainError('database_newer');
  for (const [index, source] of migrations.entries()) {
    if (index >= current) await runMigration(driver, source, index + 1);
  }
}

async function runMigration(driver: Driver, source: string, version: number) {
  try {
    await runTransaction(driver, async () => {
      await driver.execute(source);
      await driver.execute(`PRAGMA user_version = ${version}`);
    });
  } catch {
    throw new DomainError('migration_failed');
  }
}
