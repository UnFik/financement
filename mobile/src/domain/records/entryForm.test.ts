import { rupiah, zeroMoney } from '@/domain/money';
import {
  changeEntryForm,
  hasEntryInput,
  startEntryForm,
  toEntryInput,
  type EntryFormAction,
} from './entryForm';

const start = startEntryForm({
  date: '2026-12-21',
  walletIds: { expense: 'cash', income: 'bank', transfer: 'bank' },
  destinationWalletId: 'cash',
});
const change = (...actions: EntryFormAction[]) => actions.reduce(changeEntryForm, start);

const filled: EntryFormAction[] = [
  { change: 'amount', amount: rupiah(100_000) },
  { change: 'name', name: 'Belanja dapur' },
  { change: 'date', date: '2026-12-19' },
];
const parts = [
  { categoryId: 'food', amount: rupiah(70_000) },
  { categoryId: 'house', amount: rupiah(30_000) },
];

describe('entryForm', () => {
  it('PRD 2.1: starts as an expense with Rp 0, the current day and the last wallet', () => {
    expect(start).toEqual({
      type: 'expense',
      amount: zeroMoney,
      name: '',
      date: '2026-12-21',
      walletIds: { expense: 'cash', income: 'bank', transfer: 'bank' },
      destinationWalletId: 'cash',
      fee: null,
      categoryId: null,
      parts: [],
    });
  });

  it.each(['income', 'transfer'] as const)(
    'CAT-12: keeps the amount, the name and the date and clears the category for %s',
    (type) => {
      const form = change(
        ...filled,
        { change: 'category', categoryId: 'food' },
        { change: 'type', type },
      );
      expect(form).toEqual({ ...change(...filled), type });
    },
  );

  it('CAT-12: removes the parts of a split when the type changes', () => {
    const split = change(...filled, { change: 'parts', parts });
    const income = changeEntryForm(split, { change: 'type', type: 'income' });
    expect(income).toMatchObject({ type: 'income', categoryId: null, parts: [] });
    expect(changeEntryForm(income, { change: 'type', type: 'expense' }).parts).toEqual([]);
  });

  it('CAT-12: changes nothing when the user selects the current type', () => {
    const split = change(...filled, { change: 'parts', parts });
    expect(changeEntryForm(split, { change: 'type', type: 'expense' })).toBe(split);
  });

  it('PRD 2.1: keeps a different wallet for each type', () => {
    const form = change(
      { change: 'wallet', walletId: 'digital' },
      { change: 'type', type: 'income' },
    );
    expect(form.walletIds).toEqual({ expense: 'digital', income: 'bank', transfer: 'bank' });
  });

  it('R-3.1: changes only the name when the user selects a favorite', () => {
    const before = change(...filled, { change: 'category', categoryId: 'food' });
    expect(changeEntryForm(before, { change: 'name', name: 'Kopi' })).toEqual({
      ...before,
      name: 'Kopi',
    });
  });

  it('R-4.1: has one category or the parts of a split, but not the two together', () => {
    const split = change({ change: 'category', categoryId: 'food' }, { change: 'parts', parts });
    expect(split).toMatchObject({ categoryId: null, parts });
    const single = changeEntryForm(split, { change: 'category', categoryId: 'house' });
    expect(single).toMatchObject({ categoryId: 'house', parts: [] });
  });

  it('R-4.2: keeps the parts when the amount changes', () => {
    const split = change(...filled, { change: 'parts', parts });
    const form = changeEntryForm(split, { change: 'amount', amount: rupiah(120_000) });
    expect(form).toEqual({ ...split, amount: rupiah(120_000) });
  });

  it('CAT-4: changes the wallets and the fee of a transfer', () => {
    const transfer = change(
      { change: 'type', type: 'transfer' },
      { change: 'wallet', walletId: 'digital' },
      { change: 'destination', walletId: 'bank' },
      { change: 'fee', fee: rupiah(2_500) },
    );
    expect(transfer).toMatchObject({ destinationWalletId: 'bank', fee: rupiah(2_500) });
    expect(transfer.walletIds).toEqual({ expense: 'cash', income: 'bank', transfer: 'digital' });
    expect(changeEntryForm(transfer, { change: 'fee', fee: null }).fee).toBeNull();
    expect(changeEntryForm(transfer, { change: 'type', type: 'expense' }).fee).toBeNull();
  });
});

it('decision 90: changes the direction of a transfer and keeps the other input', () => {
  const transfer = change(
    ...filled,
    { change: 'type', type: 'transfer' },
    { change: 'fee', fee: rupiah(2_500) },
  );
  const swapped = changeEntryForm(transfer, { change: 'swap' });
  expect(swapped).toEqual({
    ...transfer,
    walletIds: { expense: 'cash', income: 'bank', transfer: 'cash' },
    destinationWalletId: 'bank',
  });
  expect(changeEntryForm(swapped, { change: 'swap' })).toEqual(transfer);
});

describe('decision 94: an input of the form', () => {
  const transfer = { change: 'type', type: 'transfer' } as const;

  it.each<[string, EntryFormAction[]]>([
    ['an amount', [{ change: 'amount', amount: rupiah(1) }]],
    ['a name', [{ change: 'name', name: 'Kopi' }]],
    ['a date', [{ change: 'date', date: '2026-12-20' }]],
    ['a wallet', [{ change: 'wallet', walletId: 'bank' }]],
    ['a category', [{ change: 'category', categoryId: 'food' }]],
    ['the parts of a split', [{ change: 'parts', parts }]],
    ['a destination', [transfer, { change: 'destination', walletId: 'digital' }]],
    ['a fee', [transfer, { change: 'fee', fee: rupiah(2_500) }]],
    ['a changed direction', [transfer, { change: 'swap' }]],
  ])('sees %s', (_name, actions) => {
    expect(hasEntryInput(change(...actions), start)).toBe(true);
  });

  it.each<[string, EntryFormAction[]]>([
    ['nothing', []],
    ['a different type', [transfer]],
    ['spaces as the name', [{ change: 'name', name: '  ' }]],
    ['a deleted amount', [filled[0]!, { change: 'amount', amount: zeroMoney }]],
  ])('does not see %s', (_name, actions) => {
    expect(hasEntryInput(change(...actions), start)).toBe(false);
  });

  it('compares the parts one by one', () => {
    const split = change({ change: 'parts', parts });
    const copy = parts.map((part) => ({ ...part }));
    expect(hasEntryInput({ ...split, parts: copy }, split)).toBe(false);
    expect(hasEntryInput({ ...split, parts: copy.reverse() }, split)).toBe(true);
    expect(
      hasEntryInput({ ...split, parts: [parts[0]!, { ...parts[1]!, amount: rupiah(1) }] }, split),
    ).toBe(true);
  });
});

describe('input for the save', () => {
  it('sends the parts of a split and not a category', () => {
    const form = change({ change: 'category', categoryId: 'food' }, { change: 'parts', parts });
    const input = toEntryInput(form, 'one', false);
    expect(input).toMatchObject({ id: 'one', type: 'expense', walletId: 'cash', parts });
    expect(input).not.toHaveProperty('categoryId');
  });

  it('sends the two wallets and the fee of a transfer', () => {
    const form = change(
      { change: 'type', type: 'transfer' },
      { change: 'fee', fee: rupiah(2_500) },
    );
    expect(toEntryInput(form, 'one', true)).toMatchObject({
      type: 'transfer',
      walletId: 'bank',
      destinationWalletId: 'cash',
      fee: rupiah(2_500),
      movesOpeningBalance: true,
    });
  });
});
