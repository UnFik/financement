import { todayOf, type DataContext } from '@/data/context';
import { writeWithWallets } from '@/data/wallets/walletEffects';
import { readWallet } from '@/data/wallets/walletRows';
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
): Promise<void> {
  return context.database.write(async (sql) => {
    if (await readSavedRecord(sql, id)) return;
    const { type, balance, isArchived } = await readWallet(sql, walletId);
    if (isArchived) throw new DomainError('wallet_archived');
    const isTooLarge = Math.abs(shownRealBalance.amount) > largestEntry.amount;
    throwProblems({ amount: isTooLarge ? 'too_large' : undefined });
    const realBalance = fromShownBalance(type, shownRealBalance);
    if (realBalance.amount === balance.amount) return;
    const date = todayOf(context);
    const walletIds = [walletId];
    await writeWithWallets(
      sql,
      context,
      { walletIds, move: { walletIds, date, keeps: 'opening_balance' } },
      () =>
        insertRecord(
          sql,
          context,
          {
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
          },
          {
            moreHistory: { recorded_balance: balance.amount, real_balance: realBalance.amount },
          },
        ),
    );
  });
}
