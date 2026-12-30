import { settleArchives } from '@/data/bills/archive';
import { withBudgetWarnings } from '@/data/budgets/warnings';
import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { ActivatedWallet, WriteEffects } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import { OpeningDateError } from '@/domain/wallets/openingDateError';
import { readWallet, updateWallet } from './walletRows';

type WalletIds = readonly (string | null)[];

interface OpeningMove {
  readonly walletIds: WalletIds;
  readonly date: LocalDate;
  readonly keeps: 'balance' | 'opening_balance';
}

interface WalletEffects {
  readonly walletIds: WalletIds;
  readonly move?: OpeningMove;
}

export const noEffects: WriteEffects = { activated: [], warnings: [] };

const uniqueIds = (ids: WalletIds) => [...new Set(ids.filter((id) => typeof id === 'string'))];

async function readAll(sql: Sql, ids: WalletIds) {
  const wallets = [];
  for (const id of uniqueIds(ids)) wallets.push(await readWallet(sql, id));
  return wallets;
}

export async function checkOpeningDates(sql: Sql, ids: WalletIds, date: LocalDate): Promise<void> {
  const later = (await readAll(sql, ids)).filter(({ openingDate }) => openingDate > date);
  if (later.length === 0) return;
  throw new OpeningDateError(later.map(({ id, openingDate }) => ({ walletId: id, openingDate })));
}

export async function writeWithWallets(
  sql: Sql,
  context: DataContext,
  { walletIds, move }: WalletEffects,
  write: () => Promise<void>,
): Promise<WriteEffects> {
  const before = await readAll(sql, walletIds);
  const { warnings } = await withBudgetWarnings(sql, context, 'record', write);
  await settleArchives(sql, context);
  const activated: ActivatedWallet[] = [];
  for (const { id, openingBalance, openingDate, balance: oldBalance, isArchived } of before) {
    if (move && openingDate > move.date && move.walletIds.includes(id)) {
      const { balance } = await readWallet(sql, id);
      const correction = move.keeps === 'balance' ? oldBalance.amount - balance.amount : 0;
      await updateWallet(sql, context, id, {
        opening_balance: openingBalance.amount + correction,
        opening_date: move.date,
      });
    }
    if (!isArchived) continue;
    const { name, type, balance } = await readWallet(sql, id);
    if (balance.amount === 0) continue;
    await updateWallet(sql, context, id, { archived_at: null });
    activated.push({ id, name, type, balance });
  }
  return { activated, warnings };
}
