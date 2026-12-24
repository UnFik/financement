import { rupiah } from '@/domain/money';
import type { CategoryName, EntryInput, MoneyRecord } from './types';

const base = {
  id: 'record',
  amount: rupiah(100_000),
  name: 'Contoh',
  date: '2026-12-21',
  walletId: 'wallet',
} as const;
const parts = [
  { categoryId: 'food', amount: rupiah(70_000) },
  { categoryId: 'house', amount: rupiah(30_000) },
];

describe('types', () => {
  it('R-4.1: only an expense has parts', () => {
    const split: EntryInput = { ...base, type: 'expense', parts };
    // @ts-expect-error An income has no parts.
    const income: EntryInput = { ...base, type: 'income', parts };
    // @ts-expect-error An expense has one category or parts.
    const both: EntryInput = { ...base, type: 'expense', categoryId: 'food', parts };
    expect([split, income, both]).toHaveLength(3);
  });

  it('CAT-12: a transfer has no category', () => {
    const transfer: EntryInput = {
      ...base,
      type: 'transfer',
      destinationWalletId: 'other',
      fee: null,
    };
    // @ts-expect-error A transfer has no category.
    const withCategory: EntryInput = { ...transfer, categoryId: 'food' };
    expect([transfer, withCategory]).toHaveLength(2);
  });

  it('CAT-12: the type of a saved record decides its values', () => {
    const categoryOf = (record: MoneyRecord) => {
      if (record.kind === 'transfer') {
        // @ts-expect-error A transfer has no category.
        return record.category;
      }
      return record.kind === 'income' ? record.category : undefined;
    };
    expect(categoryOf).toBeInstanceOf(Function);
  });

  it('UMUM-6: only a built-in category can have no name of its own', () => {
    const builtIn: CategoryName = { builtInKey: 'fee', name: null };
    // @ts-expect-error An added category has a name.
    const added: CategoryName = { builtInKey: null, name: null };
    expect([builtIn, added]).toHaveLength(2);
  });
});
