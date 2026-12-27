import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { changeEntry, startEntry, toEntryInput, type EntryAction } from './entryState';

const start = startEntry({
  date: parseLocalDate('2026-12-21'),
  walletIds: { expense: 'cash', income: 'cash', transfer: 'bank' },
  destinationWalletId: 'cash',
});
const parts = [
  { categoryId: 'food', amount: rupiah(70_000) },
  { categoryId: 'house', amount: rupiah(30_000) },
];
const after = (...actions: EntryAction[]) => actions.reduce(changeEntry, start);

describe('problems of the form', () => {
  it('keeps the problem of a name until the name is correct', () => {
    const refused = after({
      change: 'problems',
      problems: { name: 'empty', amount: 'not_positive' },
    });
    const long = changeEntry(refused, { change: 'name', name: 'a'.repeat(51) });
    expect(long.problems).toMatchObject({ name: 'too_long', amount: 'not_positive' });
    const correct = changeEntry(long, { change: 'name', name: 'a'.repeat(50) });
    expect(correct.problems.name).toBeUndefined();
    expect(correct.problems.amount).toBe('not_positive');
  });

  it('removes the problem of the changed field only', () => {
    const problems = { category: 'missing', wallet: 'missing', amount: 'not_positive' } as const;
    const refused = after({ change: 'problems', problems });
    const { problems: left } = changeEntry(refused, { change: 'category', categoryId: 'food' });
    expect(left.category).toBeUndefined();
    expect(left).toMatchObject({ wallet: 'missing', amount: 'not_positive' });
  });

  it('removes the problem of the parts when the amount is the sum again', () => {
    const refused = after(
      { change: 'amount', amount: rupiah(120_000) },
      { change: 'parts', parts },
      { change: 'problems', problems: { parts: 'sum_different' } },
    );
    const wrong = changeEntry(refused, { change: 'amount', amount: rupiah(110_000) });
    expect(wrong.problems.parts).toBe('sum_different');
    const correct = changeEntry(wrong, { change: 'amount', amount: rupiah(100_000) });
    expect(correct.problems.parts).toBeUndefined();
    expect(correct.form.parts).toEqual(parts);
  });

  it('removes the problem of the category when the type changes', () => {
    const problems = { category: 'missing', name: 'empty' } as const;
    const { problems: left } = after(
      { change: 'problems', problems },
      { change: 'type', type: 'income' },
    );
    expect(left.category).toBeUndefined();
    expect(left.name).toBe('empty');
  });
});

describe('input for the save', () => {
  it('sends the parts of a split and not a category', () => {
    const { form } = after({ change: 'category', categoryId: 'food' }, { change: 'parts', parts });
    const input = toEntryInput(form, 'one', false);
    expect(input).toMatchObject({ id: 'one', type: 'expense', walletId: 'cash', parts });
    expect(input.categoryId).toBeUndefined();
  });

  it('sends the two wallets and the fee of a transfer', () => {
    const { form } = after(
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
