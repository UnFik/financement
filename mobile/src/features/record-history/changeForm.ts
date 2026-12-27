import type { EntryInput, MoneyRecord, PartInput } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import type { Money } from '@/domain/money';
import type { InputProblems } from '@/domain/records/inputError';
import type { CategoryType } from '@/domain/records/recordType';

export type ChangeableRecord = Extract<MoneyRecord, { kind: CategoryType | 'split' }>;

export interface ChangeForm {
  readonly id: string;
  readonly type: CategoryType;
  readonly amount: Money;
  readonly name: string;
  readonly date: LocalDate;
  readonly walletId: string;
  readonly categoryId: string | null;
  readonly parts: readonly PartInput[];
}

export type FormChange = Partial<Omit<ChangeForm, 'id' | 'type'>>;

export function formOf(record: ChangeableRecord): ChangeForm {
  const { id, amount, name, date, wallet } = record;
  const values = { id, amount, name, date, walletId: wallet.id, categoryId: null, parts: [] };
  switch (record.kind) {
    case 'expense':
    case 'income':
      return { ...values, type: record.kind, categoryId: record.category.id };
    case 'split':
      return {
        ...values,
        type: 'expense',
        parts: record.parts.map((part) => ({ categoryId: part.category.id, amount: part.amount })),
      };
  }
}

export function toEntryInput(form: ChangeForm, movesOpeningBalance: boolean): EntryInput {
  const { type, categoryId, parts, ...values } = form;
  const entry = { ...values, movesOpeningBalance };
  return type === 'expense' && parts.length > 0
    ? { ...entry, type, parts }
    : { ...entry, type, categoryId };
}

export function problemsAfter(problems: InputProblems, change: FormChange): InputProblems {
  const changed = Object.keys(change).map((field) => [field, undefined]);
  return {
    ...problems,
    ...Object.fromEntries(changed),
    ...(change.amount && { parts: undefined }),
  };
}
