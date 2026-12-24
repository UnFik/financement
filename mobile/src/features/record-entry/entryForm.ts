import type { PartInput } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import { zeroMoney, type Money } from '@/domain/money';
import type { EntryType } from '@/domain/records/recordType';

export type WalletOfType = Readonly<Record<EntryType, string | null>>;

export interface EntryForm {
  readonly type: EntryType;
  readonly amount: Money;
  readonly name: string;
  readonly date: LocalDate;
  readonly walletIds: WalletOfType;
  readonly destinationWalletId: string | null;
  readonly fee: Money | null;
  readonly categoryId: string | null;
  readonly parts: readonly PartInput[];
}

export type EntryFormAction =
  | { readonly change: 'type'; readonly type: EntryType }
  | { readonly change: 'amount'; readonly amount: Money }
  | { readonly change: 'name'; readonly name: string }
  | { readonly change: 'date'; readonly date: LocalDate }
  | { readonly change: 'wallet'; readonly walletId: string }
  | { readonly change: 'destination'; readonly walletId: string }
  | { readonly change: 'fee'; readonly fee: Money | null }
  | { readonly change: 'category'; readonly categoryId: string }
  | { readonly change: 'parts'; readonly parts: readonly PartInput[] };

export interface EntryFormStart {
  date: LocalDate;
  walletIds: WalletOfType;
  destinationWalletId: string | null;
}

export function startEntryForm({
  date,
  walletIds,
  destinationWalletId,
}: EntryFormStart): EntryForm {
  return {
    type: 'expense',
    amount: zeroMoney,
    name: '',
    date,
    walletIds,
    destinationWalletId,
    fee: null,
    categoryId: null,
    parts: [],
  };
}

export function changeEntryForm(form: EntryForm, action: EntryFormAction): EntryForm {
  switch (action.change) {
    case 'type':
      if (action.type === form.type) return form;
      return { ...form, type: action.type, fee: null, categoryId: null, parts: [] };
    case 'amount':
      return { ...form, amount: action.amount };
    case 'name':
      return { ...form, name: action.name };
    case 'date':
      return { ...form, date: action.date };
    case 'wallet':
      return { ...form, walletIds: { ...form.walletIds, [form.type]: action.walletId } };
    case 'destination':
      return { ...form, destinationWalletId: action.walletId };
    case 'fee':
      return { ...form, fee: action.fee };
    case 'category':
      return { ...form, categoryId: action.categoryId, parts: [] };
    case 'parts':
      return { ...form, categoryId: null, parts: action.parts };
  }
}
