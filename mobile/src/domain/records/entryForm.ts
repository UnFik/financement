import type { LocalDate } from '@/domain/localDate';
import { zeroMoney, type Money } from '@/domain/money';
import type { EntryPart } from './entryAmount';
import type { EntryType } from './recordType';

export type WalletOfType = Readonly<Record<EntryType, string | null>>;

export type WalletSide = 'wallet' | 'destination';

export interface EntryForm {
  readonly type: EntryType;
  readonly amount: Money;
  readonly name: string;
  readonly date: LocalDate;
  readonly walletIds: WalletOfType;
  readonly destinationWalletId: string | null;
  readonly fee: Money | null;
  readonly categoryId: string | null;
  readonly parts: readonly EntryPart[];
}

export type EntryFormAction =
  | { readonly change: 'type'; readonly type: EntryType }
  | { readonly change: 'amount'; readonly amount: Money }
  | { readonly change: 'name'; readonly name: string }
  | { readonly change: 'date'; readonly date: LocalDate }
  | { readonly change: 'wallet'; readonly walletId: string }
  | { readonly change: 'destination'; readonly walletId: string }
  | { readonly change: 'swap' }
  | { readonly change: 'fee'; readonly fee: Money | null }
  | { readonly change: 'category'; readonly categoryId: string }
  | { readonly change: 'parts'; readonly parts: readonly EntryPart[] };

export interface EntryFormStart {
  date: LocalDate;
  walletIds: WalletOfType;
  destinationWalletId: string | null;
  type?: EntryType;
  amount?: Money;
  name?: string;
}

export const startEntryForm = (start: EntryFormStart): EntryForm => ({
  type: 'expense',
  amount: zeroMoney,
  name: '',
  fee: null,
  categoryId: null,
  parts: [],
  ...start,
});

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
    case 'swap':
      return {
        ...form,
        walletIds: { ...form.walletIds, transfer: form.destinationWalletId },
        destinationWalletId: form.walletIds.transfer,
      };
    case 'fee':
      return { ...form, fee: action.fee };
    case 'category':
      return { ...form, categoryId: action.categoryId, parts: [] };
    case 'parts':
      return { ...form, categoryId: null, parts: action.parts };
  }
}

export function toEntryInput(form: EntryForm, id: string, movesOpeningBalance: boolean) {
  const { type, amount, name, date, categoryId, parts } = form;
  const entry = { id, amount, name, date, walletId: form.walletIds[type], movesOpeningBalance };
  switch (type) {
    case 'expense':
      return parts.length > 0 ? { ...entry, type, parts } : { ...entry, type, categoryId };
    case 'income':
      return { ...entry, type, categoryId };
    case 'transfer':
      return { ...entry, type, destinationWalletId: form.destinationWalletId, fee: form.fee };
  }
}
