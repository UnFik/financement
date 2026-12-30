import type { BudgetUse } from '@/domain/budgets/budgetUse';
import type { LocalDate } from '@/domain/localDate';
import type { Money } from '@/domain/money';
import type { CategoryType, EntryType, RecordType } from '@/domain/records/recordType';
import type { WalletType } from '@/domain/wallets/walletType';

export type { CategoryType, EntryType, RecordType, WalletType };

export interface Wallet {
  readonly id: string;
  readonly name: string;
  readonly type: WalletType;
  readonly openingBalance: Money;
  readonly openingDate: LocalDate;
  readonly balance: Money;
  readonly isArchived: boolean;
}

export type WalletLabel = Pick<Wallet, 'id' | 'name' | 'type'>;
export type ActivatedWallet = Pick<Wallet, 'id' | 'name' | 'type' | 'balance'>;

export type BuiltInCategoryKey =
  | 'food'
  | 'shopping'
  | 'transport'
  | 'entertainment'
  | 'house'
  | 'health'
  | 'education'
  | 'fee'
  | 'salary'
  | 'bonus'
  | 'gift'
  | 'other';

export type CategoryName =
  | { readonly builtInKey: BuiltInCategoryKey; readonly name: string | null }
  | { readonly builtInKey: null; readonly name: string };

export interface NewWarning {
  readonly category: CategoryLabel;
  readonly threshold: 80 | 100;
  readonly use: BudgetUse;
}

export interface WriteEffects {
  readonly activated: readonly ActivatedWallet[];
  readonly warnings: readonly NewWarning[];
}

export type CategoryLabel = CategoryName & {
  readonly id: string;
  readonly type: CategoryType;
  readonly icon: string;
};

export type Category = CategoryLabel & {
  readonly isArchived: boolean;
  readonly madeByBill?: 'bill' | 'once';
};

interface RecordBase {
  readonly id: string;
  readonly amount: Money;
  readonly date: LocalDate;
  readonly timeZone: string;
  readonly createdAt: number;
  readonly wallet: WalletLabel;
}

export interface RecordPart {
  readonly category: CategoryLabel;
  readonly amount: Money;
}

export interface ExpenseRecord extends RecordBase {
  readonly kind: 'expense';
  readonly name: string;
  readonly category: CategoryLabel;
}

export interface SplitRecord extends RecordBase {
  readonly kind: 'split';
  readonly name: string;
  readonly parts: readonly RecordPart[];
}

export interface FeeRecord extends RecordBase {
  readonly kind: 'fee';
  readonly transferId: string;
  readonly category: CategoryLabel;
}

export interface IncomeRecord extends RecordBase {
  readonly kind: 'income';
  readonly name: string;
  readonly category: CategoryLabel;
}

export interface TransferRecord extends RecordBase {
  readonly kind: 'transfer';
  readonly name: string;
  readonly destinationWallet: WalletLabel;
  readonly fee: Money | null;
}

export interface AdjustmentRecord extends RecordBase {
  readonly kind: 'adjustment';
  readonly recordedBalance: Money;
  readonly realBalance: Money;
}

export type MoneyRecord =
  ExpenseRecord | SplitRecord | FeeRecord | IncomeRecord | TransferRecord | AdjustmentRecord;

export interface PartInput {
  readonly categoryId: string;
  readonly amount: Money;
}

interface EntryInputBase {
  readonly id: string;
  readonly amount: Money;
  readonly name: string;
  readonly date: LocalDate;
  readonly walletId: string | null;
  readonly movesOpeningBalance?: boolean;
}

interface OneCategory {
  readonly categoryId: string | null;
  readonly parts?: never;
}

interface ManyCategories {
  readonly categoryId?: never;
  readonly parts: readonly PartInput[];
}

export type ExpenseInput = EntryInputBase & { readonly type: 'expense' } & (
    OneCategory | ManyCategories
  );

export type IncomeInput = EntryInputBase & { readonly type: 'income' } & OneCategory;

export interface TransferInput extends EntryInputBase {
  readonly type: 'transfer';
  readonly destinationWalletId: string | null;
  readonly fee: Money | null;
  readonly categoryId?: never;
  readonly parts?: never;
}

export type EntryInput = ExpenseInput | IncomeInput | TransferInput;

export interface Favorite {
  readonly id: string;
  readonly type: EntryType;
  readonly name: string;
}

export type SyncedEntity = 'wallet' | 'category' | 'record' | 'favorite';
export type BillEntity = 'bill' | 'due' | 'payment' | 'routine' | 'routine_period';
export type HistoryEntity = SyncedEntity | BillEntity | 'limit' | 'move' | 'start_day' | 'refund';
export type HistoryValue = Readonly<Record<string, unknown>>;

export interface HistoryRow {
  readonly id: number;
  readonly entity: HistoryEntity;
  readonly entityId: string;
  readonly changedAt: number;
  readonly valueBefore: HistoryValue | null;
  readonly valueAfter: HistoryValue | null;
}
