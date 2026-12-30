import { readCategoryRow, isArchivedRow } from '@/data/categories/categoryRows';
import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { EntryInput } from '@/data/types';
import { readWallet } from '@/data/wallets/walletRows';
import { DomainError } from '@/domain/errors';
import { amountProblem, partsProblem } from '@/domain/records/entryAmount';
import { throwProblems, type InputProblems } from '@/domain/records/inputError';
import { cleanName, nameProblem } from '@/domain/records/names';
import type { PartRow, RecordValues, SavedRecord } from './recordRows';

export interface CheckedEntry {
  readonly values: RecordValues;
  readonly parts: readonly PartRow[];
  readonly fee: number | null;
}

function categoryProblems(input: EntryInput): InputProblems {
  if (input.type === 'transfer') return {};
  if (input.parts) return { parts: partsProblem(input.amount, input.parts) };
  return { category: input.categoryId === null ? 'missing' : undefined };
}

const feeOf = (input: EntryInput) =>
  input.type === 'transfer' && input.fee?.amount !== 0 ? input.fee : null;

function transferProblems(input: EntryInput): InputProblems {
  if (input.type !== 'transfer') return {};
  const isSame = input.destinationWalletId === input.walletId;
  const fee = feeOf(input);
  return {
    destinationWallet:
      input.destinationWalletId === null ? 'missing' : isSame ? 'same_wallet' : undefined,
    fee: fee ? amountProblem(fee) : undefined,
  };
}

const problemsOf = (
  context: DataContext,
  input: EntryInput,
  before: SavedRecord | null,
): InputProblems => ({
  amount: amountProblem(input.amount),
  name: nameProblem(input.name),
  date:
    input.date !== before?.row.local_date && input.date > todayOf(context)
      ? 'after_today'
      : undefined,
  wallet: input.walletId === null ? 'missing' : undefined,
  ...categoryProblems(input),
  ...transferProblems(input),
});

const walletIdsOf = ({ row }: SavedRecord) => [row.wallet_id, row.destination_wallet_id];
const categoryIdsOf = ({ row, parts }: SavedRecord) => [
  row.category_id,
  ...parts.map(({ category_id }) => category_id),
];

async function checkWallet(sql: Sql, id: string, before: SavedRecord | null) {
  const { isArchived } = await readWallet(sql, id);
  const isKept = before !== null && walletIdsOf(before).includes(id);
  if (isArchived && !isKept) throw new DomainError('wallet_archived');
}

async function checkCategory(
  sql: Sql,
  id: string,
  type: EntryInput['type'],
  before: SavedRecord | null,
  keptIds: readonly (string | null)[],
) {
  const row = await readCategoryRow(sql, id);
  if (row.type !== type) throw new DomainError('category_not_found');
  const isKept = keptIds.includes(id) || (before !== null && categoryIdsOf(before).includes(id));
  if (isArchivedRow(row) && !isKept) throw new DomainError('category_archived');
}

export async function checkEntry(
  sql: Sql,
  context: DataContext,
  input: EntryInput,
  before: SavedRecord | null = null,
  keptCategoryIds: readonly (string | null)[] = [],
): Promise<CheckedEntry> {
  const problems = problemsOf(context, input, before);
  throwProblems(problems);
  if (input.walletId === null) throw new DomainError('wallet_not_found');
  const isTransfer = input.type === 'transfer';
  const values: RecordValues = {
    name: cleanName(input.name),
    amount: input.amount.amount,
    wallet_id: input.walletId,
    destination_wallet_id: isTransfer ? input.destinationWalletId : null,
    category_id: input.categoryId ?? null,
    local_date: input.date,
  };
  const parts = (input.parts ?? []).map(({ categoryId, amount }) => ({
    category_id: categoryId,
    amount: amount.amount,
  }));
  for (const id of [values.wallet_id, values.destination_wallet_id]) {
    if (id !== null) await checkWallet(sql, id, before);
  }
  for (const id of [values.category_id, ...parts.map(({ category_id }) => category_id)]) {
    if (id !== null) await checkCategory(sql, id, input.type, before, keptCategoryIds);
  }
  return { values, parts, fee: feeOf(input)?.amount ?? null };
}
