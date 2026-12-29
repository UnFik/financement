import type { Database, Sql } from '@/data/database/types';

async function eraseAll(sql: Sql) {
  await sql.run('PRAGMA secure_delete = ON');
  await sql.run('PRAGMA defer_foreign_keys = ON');
  const tables = await sql.all<{ name: string }>(
    `SELECT name FROM sqlite_master
     WHERE type = 'table' AND name NOT LIKE 'sqlite~_%' ESCAPE '~'`,
  );
  for (const { name } of tables) await sql.run(`DELETE FROM "${name}"`);
}

export async function removeOldDatabase(
  database: Database,
  deleteOld: () => Promise<void>,
): Promise<void> {
  const steps = [() => database.write(eraseAll), () => database.close(), deleteOld];
  for (const step of steps) await step().catch(() => undefined);
}
