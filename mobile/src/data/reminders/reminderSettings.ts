import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { ReminderDays } from '@/domain/bills/billValues';
import { isAllowed, isAvailable } from './nativeModule';

const offKey = 'bill_reminders_off';
const askedKey = 'reminder_permission_asked';

export interface ReminderSettings {
  readonly isAvailable: boolean;
  readonly isOn: boolean;
  readonly isAllowed: boolean;
}

const hasKey = async (sql: Sql, key: string) =>
  Boolean(await sql.first('SELECT 1 FROM settings WHERE key = ?', [key]));

const setKey = (sql: Sql, key: string) =>
  sql.run("INSERT OR IGNORE INTO settings (key, value) VALUES (?, 'yes')", [key]);

export const areBillRemindersOn = async ({ database }: DataContext) =>
  !(await hasKey(database, offKey));

export async function getReminderSettings(context: DataContext): Promise<ReminderSettings> {
  return {
    isAvailable,
    isOn: await areBillRemindersOn(context),
    isAllowed: await isAllowed(),
  };
}

export function setBillReminders({ database }: DataContext, isOn: boolean): Promise<void> {
  return database.write(async (sql) => {
    if (isOn) await sql.run('DELETE FROM settings WHERE key = ?', [offKey]);
    else await setKey(sql, offKey);
  });
}

export async function takeFirstQuestion(
  { database }: DataContext,
  reminder: ReminderDays | null,
): Promise<boolean> {
  if (!isAvailable || reminder === null) return false;
  return database.write(async (sql) => {
    if (await hasKey(sql, askedKey)) return false;
    await setKey(sql, askedKey);
    return true;
  });
}
