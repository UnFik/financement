import type { NewRoutine } from '@/data/routines/routines';
import type { RoutineTerm, RoutineType } from '@/domain/bills/routines';
import { money, zeroMoney, type Money } from '@/domain/money';

export interface RoutineDraft {
  readonly type: RoutineType;
  readonly amount: Money | null;
  readonly name: string;
  readonly day: number;
  readonly categoryId: string | null;
  readonly walletId: string | null;
  readonly toWalletId: string | null;
}

export const emptyDraft = (day: number): RoutineDraft => ({
  type: 'income',
  amount: null,
  name: '',
  day,
  categoryId: null,
  walletId: null,
  toWalletId: null,
});

export const draftOf = (type: RoutineType, term: RoutineTerm): RoutineDraft => ({
  type,
  amount: money(term.amount),
  name: term.name,
  day: term.day,
  categoryId: term.category_id,
  walletId: term.wallet_id,
  toWalletId: term.to_wallet_id,
});

export const inputOf = (
  { amount, name, day, categoryId, walletId, toWalletId }: RoutineDraft,
  defaultWalletId: string | null,
): Omit<NewRoutine, 'id' | 'type'> => ({
  amount: amount ?? zeroMoney,
  name,
  day,
  categoryId,
  walletId: walletId ?? defaultWalletId,
  toWalletId,
});
