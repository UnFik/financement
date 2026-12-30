import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';

const offKey = 'bill_reminders_off';

const hasKey = async (sql: Sql, key: string) =>
  Boolean(await sql.first('SELECT 1 FROM settings WHERE key = ?', [key]));

const setKey = (sql: Sql, key: string) =>
  sql.run("INSERT OR IGNORE INTO settings (key, value) VALUES (?, 'yes')", [key]);

export const areBillRemindersOn = async ({ database }: DataContext) =>
  !(await hasKey(database, offKey));

export function setBillReminders({ database }: DataContext, isOn: boolean): Promise<void> {
  return database.write(async (sql) => {
    if (isOn) await sql.run('DELETE FROM settings WHERE key = ?', [offKey]);
    else await setKey(sql, offKey);
  });
}
