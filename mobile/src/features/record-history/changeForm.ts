import type { MoneyRecord } from '@/data/types';
import { startEntryForm, type EntryForm, type EntryFormAction } from '@/domain/records/entryForm';
import type { InputProblems } from '@/domain/records/inputError';
import type { EntryType } from '@/domain/records/recordType';

export type ChangeableRecord = Extract<MoneyRecord, { kind: EntryType | 'split' }>;

export function formOf(record: ChangeableRecord): EntryForm {
  const { amount, name, date, wallet } = record;
  const form = startEntryForm({
    type: record.kind === 'split' ? 'expense' : record.kind,
    amount,
    name,
    date,
    walletIds: { expense: wallet.id, income: wallet.id, transfer: wallet.id },
    destinationWalletId: null,
  });
  switch (record.kind) {
    case 'expense':
    case 'income':
      return { ...form, categoryId: record.category.id };
    case 'transfer':
      return { ...form, destinationWalletId: record.destinationWallet.id, fee: record.fee };
    case 'split':
      return {
        ...form,
        parts: record.parts.map((part) => ({ categoryId: part.category.id, amount: part.amount })),
      };
  }
}

export function problemsAfter(
  problems: InputProblems,
  change: EntryFormAction['change'],
): InputProblems {
  const clearsParts = change === 'amount' || change === 'category';
  return { ...problems, [change]: undefined, ...(clearsParts && { parts: undefined }) };
}
