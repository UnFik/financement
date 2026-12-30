import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { createWalletIn, type WalletInput } from '@/data/wallets/walletRepository';
import { zeroMoney } from '@/domain/money';

export interface Introduction {
  readonly isComplete: boolean;
  readonly showsDataWarning: boolean;
}

const completeKey = 'introduction_complete';
const warningKey = 'data_warning';

const readKeys = async (sql: Sql) =>
  (
    await sql.all<{ key: string }>('SELECT key FROM settings WHERE key IN (?, ?)', [
      completeKey,
      warningKey,
    ])
  ).map(({ key }) => key);

const setKey = (sql: Sql, key: string) =>
  sql.run("INSERT INTO settings (key, value) VALUES (?, 'yes')", [key]);

export async function getIntroduction({ database }: DataContext): Promise<Introduction> {
  const keys = await readKeys(database);
  return {
    isComplete: keys.includes(completeKey),
    showsDataWarning: keys.includes(warningKey),
  };
}

export function completeIntroduction(context: DataContext, wallet: WalletInput): Promise<void> {
  return context.database.write(async (sql) => {
    if ((await readKeys(sql)).includes(completeKey)) return;
    await createWalletIn(sql, context, wallet);
    await setKey(sql, completeKey);
  });
}

export function skipIntroduction(
  context: DataContext,
  { id, name }: Pick<WalletInput, 'id' | 'name'>,
): Promise<void> {
  return context.database.write(async (sql) => {
    if ((await readKeys(sql)).includes(completeKey)) return;
    await createWalletIn(sql, context, {
      id,
      name,
      type: 'cash',
      shownOpeningBalance: zeroMoney,
      openingDate: todayOf(context),
    });
    await setKey(sql, completeKey);
    await setKey(sql, warningKey);
  });
}

export async function hasDataWarning(sql: Sql): Promise<boolean> {
  return (await readKeys(sql)).includes(warningKey);
}

export async function removeDataWarning(sql: Sql): Promise<void> {
  await sql.run('DELETE FROM settings WHERE key = ?', [warningKey]);
}
