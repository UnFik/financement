import { todayOf, type DataContext } from '@/data/context';
import { noEffects, writeWithWallets } from '@/data/wallets/walletEffects';
import { readWallet } from '@/data/wallets/walletRows';
import type { WriteEffects } from '@/data/types';
import { DomainError } from '@/domain/errors';
import { largestEntry, type Money } from '@/domain/money';
import { throwProblems } from '@/domain/records/inputError';
import { fromShownBalance } from '@/domain/wallets/walletType';
import { insertRecord, readSavedRecord } from './recordRows';

export interface AdjustmentInput {
  readonly id: string;
  readonly walletId: string;
  readonly shownRealBalance: Money;
}

export function saveAdjustment(
  context: DataContext,
  { id, walletId, shownRealBalance }: AdjustmentInput,
): Promise<WriteEffects> {
  return context.database.write(async (sql) => {
    if (await readSavedRecord(sql, id)) return noEffects;
    const { type, balance, isArchived } = await readWallet(sql, walletId);
    if (isArchived) throw new DomainError('wallet_archived');
    const isTooLarge = Math.abs(shownRealBalance.amount) > largestEntry.amount;
    throwProblems({ amount: isTooLarge ? 'too_large' : undefined });
    const realBalance = fromShownBalance(type, shownRealBalance);
    if (realBalance.amount === balance.amount) return noEffects;
    const date = todayOf(context);
    const walletIds = [walletId];
    return writeWithWallets(
      sql,
      context,
      { walletIds, move: { walletIds, date, keeps: 'opening_balance' } },
      () =>
        insertRecord(sql, context, {
          id,
          type: 'adjustment',
          name: null,
          amount: realBalance.amount - balance.amount,
          currency: balance.currency,
          wallet_id: walletId,
          destination_wallet_id: null,
          category_id: null,
          transfer_id: null,
          local_date: date,
          recorded_balance: balance.amount,
          real_balance: realBalance.amount,
        }),
    );
  });
}
