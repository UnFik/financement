import type { EntryInput } from '@/data/types';
import { amountProblem, partsProblem } from '@/domain/records/entryAmount';
import type { InputProblems } from '@/domain/records/inputError';
import { nameProblem } from '@/domain/records/names';
import {
  changeEntryForm,
  startEntryForm,
  type EntryForm,
  type EntryFormAction,
  type EntryFormStart,
} from './entryForm';

export interface EntryState {
  readonly form: EntryForm;
  readonly problems: InputProblems;
}

export type EntryAction =
  EntryFormAction | { readonly change: 'problems'; readonly problems: InputProblems };

export const startEntry = (start: EntryFormStart): EntryState => ({
  form: startEntryForm(start),
  problems: {},
});

export function changeEntry({ form, problems }: EntryState, action: EntryAction): EntryState {
  if (action.change === 'problems') return { form, problems: action.problems };
  const next = changeEntryForm(form, action);
  return { form: next, problems: problemsAfter(problems, next, action.change) };
}

function problemsAfter(
  problems: InputProblems,
  form: EntryForm,
  change: EntryFormAction['change'],
): InputProblems {
  const { amount, name, parts } = problems;
  const remaining: InputProblems = {
    ...problems,
    amount: amount && amountProblem(form.amount),
    name: name && nameProblem(form.name),
    parts: parts && partsProblem(form.amount, form.parts),
  };
  switch (change) {
    case 'type':
      return { amount: remaining.amount, name: remaining.name, date: remaining.date };
    case 'category':
    case 'parts':
      return { ...remaining, category: undefined, parts: undefined };
    case 'wallet':
    case 'destination':
      return { ...remaining, wallet: undefined, destinationWallet: undefined };
    case 'date':
    case 'fee':
      return { ...remaining, [change]: undefined };
    case 'amount':
    case 'name':
      return remaining;
  }
}

export function toEntryInput(
  form: EntryForm,
  id: string,
  movesOpeningBalance: boolean,
): EntryInput {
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
