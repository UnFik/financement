import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { ActivatedWallet } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import { OpeningDateError } from '@/domain/wallets/openingDateError';
import { readWallet, updateWallet } from './walletRows';

interface WalletEffects {
  readonly walletIds: readonly (string | null | undefined)[];
  readonly date?: LocalDate;
  readonly datedWalletIds?: readonly (string | null | undefined)[];
  readonly keeps: 'balance' | 'opening balance';
}

const uniqueIds = (ids: readonly (string | null | undefined)[]) => [
  ...new Set(ids.filter((id) => typeof id === 'string')),
];

async function readAll(sql: Sql, ids: readonly (string | null | undefined)[]) {
  const wallets = [];
  for (const id of uniqueIds(ids)) wallets.push(await readWallet(sql, id));
  return wallets;
}

export async function checkOpeningDates(
  sql: Sql,
  ids: readonly (string | null | undefined)[],
  date: LocalDate,
): Promise<void> {
  const later = (await readAll(sql, ids)).filter(({ openingDate }) => openingDate > date);
  if (later.length === 0) return;
  throw new OpeningDateError(later.map(({ id, openingDate }) => ({ walletId: id, openingDate })));
}

export async function writeWithWallets(
  sql: Sql,
  context: DataContext,
  { walletIds, date, datedWalletIds = walletIds, keeps }: WalletEffects,
  write: () => Promise<void>,
): Promise<ActivatedWallet[]> {
  const before = await readAll(sql, [...walletIds, ...datedWalletIds]);
  await write();
  const activated: ActivatedWallet[] = [];
  for (const { id, openingBalance, openingDate, balance: oldBalance, isArchived } of before) {
    if (date && openingDate > date && datedWalletIds.includes(id)) {
      const { balance } = await readWallet(sql, id);
      const correction = keeps === 'balance' ? oldBalance.amount - balance.amount : 0;
      await updateWallet(sql, context, id, {
        opening_balance: openingBalance.amount + correction,
        opening_date: date,
      });
    }
    if (!isArchived) continue;
    const { name, type, balance } = await readWallet(sql, id);
    if (balance.amount === 0) continue;
    await updateWallet(sql, context, id, { archived_at: null });
    activated.push({ id, name, type, balance });
  }
  return activated;
}
