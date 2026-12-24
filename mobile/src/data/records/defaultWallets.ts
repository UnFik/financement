import type { DataContext } from '@/data/context';
import type { EntryType } from '@/data/types';
import { listWallets } from '@/data/wallets/walletRepository';

export interface DefaultWallets {
  readonly walletIds: Readonly<Record<EntryType, string | null>>;
  readonly destinationWalletId: string | null;
}

export async function getDefaultWallets(context: DataContext): Promise<DefaultWallets> {
  const activeIds = (await listWallets(context)).map(({ id }) => id);
  const lastRecordOf = (type: EntryType) =>
    context.database.first<{ wallet_id: string; destination_wallet_id: string | null }>(
      `SELECT wallet_id, destination_wallet_id FROM records
       WHERE type = ? AND transfer_id IS NULL AND deleted_at IS NULL
       ORDER BY created_at DESC, rowid DESC LIMIT 1`,
      [type],
    );
  const activeOrFirst = (id: string | null | undefined, ids: readonly string[]) =>
    ids.find((activeId) => activeId === id) ?? ids[0] ?? null;
  const expense = await lastRecordOf('expense');
  const income = await lastRecordOf('income');
  const transfer = await lastRecordOf('transfer');
  const source = activeOrFirst(transfer?.wallet_id, activeIds);
  return {
    walletIds: {
      expense: activeOrFirst(expense?.wallet_id, activeIds),
      income: activeOrFirst(income?.wallet_id, activeIds),
      transfer: source,
    },
    destinationWalletId: activeOrFirst(
      transfer?.destination_wallet_id,
      activeIds.filter((id) => id !== source),
    ),
  };
}
