import type { Driver, SqlValue } from '@/data/database/types';
import { createNodeDriver } from '@/test/nodeDriver';
import { migrations } from '.';
import { runMigrations } from './runMigrations';

type Row = Record<string, SqlValue>;

const times = { created_at: 1, updated_at: 1 };
const wallet = {
  id: 'cash',
  name: 'Tunai',
  type: 'cash',
  currency: 'IDR',
  opening_balance: 0,
  opening_date: '2026-12-21',
  ...times,
};
const expense = {
  id: 'expense',
  type: 'expense',
  name: 'Kopi',
  amount: 1_800_000,
  currency: 'IDR',
  wallet_id: 'cash',
  category_id: 'food',
  local_date: '2026-12-21',
  time_zone: 'Asia/Jakarta',
  ...times,
};
const transfer = {
  ...expense,
  id: 'transfer',
  type: 'transfer',
  destination_wallet_id: 'bank',
  category_id: null,
};
const fee = { ...expense, id: 'fee', name: null, transfer_id: 'transfer' };
const adjustment = {
  ...expense,
  id: 'adjustment',
  type: 'adjustment',
  name: null,
  category_id: null,
};
const income = { ...expense, id: 'income', type: 'income', category_id: 'salary' };

describe('first tables', () => {
  let driver: Driver;
  const insert = (table: string, row: Row) => {
    const columns = Object.keys(row);
    const marks = columns.map(() => '?').join(', ');
    return driver.run(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${marks})`,
      Object.values(row),
    );
  };

  beforeEach(async () => {
    driver = createNodeDriver();
    await driver.execute('PRAGMA foreign_keys = ON');
    await runMigrations(driver, migrations);
    await insert('wallets', wallet);
    await insert('wallets', { ...wallet, id: 'bank', name: 'Rekening Utama', type: 'bank' });
    await insert('wallets', { ...wallet, id: 'yen', name: 'Yen', currency: 'JPY' });
    const category = { type: 'expense', position: 1, ...times };
    await insert('categories', { ...category, id: 'food', built_in_key: 'food' });
    await insert('categories', { ...category, id: 'home', built_in_key: 'home' });
    await insert('categories', {
      ...category,
      id: 'salary',
      type: 'income',
      built_in_key: 'salary',
    });
  });
  afterEach(() => driver.close());

  it('accepts each type of record', async () => {
    for (const row of [expense, income, transfer, fee, adjustment]) await insert('records', row);
    await insert('records', { ...adjustment, id: 'lower', amount: -1_000_000 });
    const split = { ...expense, id: 'split', category_id: null };
    await insert('records', split);
    await insert('record_parts', {
      record_id: 'split',
      category_id: 'food',
      amount: 1,
      position: 1,
    });
    expect(await driver.all('SELECT id FROM records')).toHaveLength(7);
  });

  it.each<[string, Row]>([
    ['an amount of zero', { ...expense, amount: 0 }],
    ['an expense below zero', { ...expense, amount: -1 }],
    ['an adjustment of zero', { ...adjustment, amount: 0 }],
    ['an amount with a decimal point', { ...expense, amount: 1.5 }],
    ['a name with only spaces', { ...expense, name: '  ' }],
    ['an expense without a name', { ...expense, name: null }],
    ['an unknown type', { ...expense, type: 'refund' }],
    ['a date that does not exist', { ...expense, local_date: '2026-02-30' }],
    ['a date in a different form', { ...expense, local_date: '21-12-2026' }],
    ['a record without a wallet', { ...expense, wallet_id: 'missing' }],
    ['UANG-2: a currency that is not the currency of the wallet', { ...expense, currency: 'JPY' }],
    [
      'UANG-2: a transfer to a wallet with a different currency',
      { ...transfer, destination_wallet_id: 'yen' },
    ],
    [
      'PRD 4.3: a transfer with the same two wallets',
      { ...transfer, destination_wallet_id: 'cash' },
    ],
    ['a transfer with one wallet', { ...transfer, destination_wallet_id: null }],
    ['an expense with two wallets', { ...expense, destination_wallet_id: 'bank' }],
    ['CAT-12: a transfer with a category', { ...transfer, category_id: 'food' }],
    ['CAT-13: an income without a category', { ...income, category_id: null }],
    ['an income with a category for expenses', { ...income, category_id: 'food' }],
    ['a fee without its transfer', fee],
    ['a deletion time without a deletion date', { ...expense, deleted_at: 1 }],
  ])('refuses %s', async (_, row) => {
    await expect(insert('records', row)).rejects.toThrow();
    expect(await driver.all('SELECT id FROM records')).toEqual([]);
  });

  it('CAT-8: refuses a second record with the same id', async () => {
    await insert('records', expense);
    await expect(insert('records', expense)).rejects.toThrow('UNIQUE');
  });

  it('R-4.1: refuses parts for an income, and the same category two times', async () => {
    await insert('records', income);
    await insert('records', { ...expense, category_id: null });
    const part = { record_id: 'expense', category_id: 'food', amount: 1, position: 1 };
    await expect(insert('record_parts', { ...part, record_id: 'income' })).rejects.toThrow();
    await expect(insert('record_parts', { ...part, category_id: 'salary' })).rejects.toThrow();
    await insert('record_parts', part);
    await expect(insert('record_parts', part)).rejects.toThrow('UNIQUE');
  });

  it('PRD 4.3: permits one fee for a transfer and removes it with the transfer', async () => {
    await insert('records', transfer);
    await insert('records', fee);
    await expect(insert('records', { ...fee, id: 'second' })).rejects.toThrow('UNIQUE');
    await driver.run("DELETE FROM records WHERE id = 'transfer'");
    expect(await driver.all('SELECT id FROM records')).toEqual([]);
  });

  it('keeps a wallet and a category that a record uses', async () => {
    await insert('records', expense);
    await expect(driver.run("DELETE FROM wallets WHERE id = 'cash'")).rejects.toThrow();
    await expect(driver.run("DELETE FROM categories WHERE id = 'food'")).rejects.toThrow();
  });

  it('permits a changed name for a built-in category, and one built-in category for each key', async () => {
    await driver.run("UPDATE categories SET name = 'Jajan' WHERE id = 'food'");
    const category = { id: 'new', type: 'expense', position: 9, ...times };
    await expect(insert('categories', category)).rejects.toThrow('CHECK');
    await expect(insert('categories', { ...category, name: 'Olahraga' })).rejects.toThrow('CHECK');
    await insert('categories', { ...category, id: 'sport', name: 'Olahraga', icon: 'sport' });
    await expect(insert('categories', { ...category, built_in_key: 'food' })).rejects.toThrow(
      'UNIQUE',
    );
    await insert('categories', { ...category, type: 'income', built_in_key: 'food' });
  });

  it('stores the values before and after a change as JSON', async () => {
    const change = { entity: 'record', entity_id: 'expense', changed_at: 1 };
    await insert('change_log', { ...change, value_after: '{"amount":1}' });
    await expect(insert('change_log', change)).rejects.toThrow('CHECK');
    await expect(insert('change_log', { ...change, value_after: 'text' })).rejects.toThrow('CHECK');
  });

  it.each([
    [
      'records_by_date',
      `SELECT * FROM records WHERE deleted_at IS NULL AND local_date BETWEEN '2026-12-01' AND '2026-12-31'
       ORDER BY local_date DESC, created_at DESC`,
    ],
    [
      'records_by_wallet',
      "SELECT sum(amount) FROM records WHERE deleted_at IS NULL AND wallet_id = 'cash'",
    ],
    [
      'records_by_destination',
      "SELECT sum(amount) FROM records WHERE deleted_at IS NULL AND destination_wallet_id = 'cash'",
    ],
    [
      'records_by_category',
      "SELECT * FROM records WHERE deleted_at IS NULL AND category_id = 'food'",
    ],
    ['record_parts_by_category', "SELECT * FROM record_parts WHERE category_id = 'food'"],
    [
      'records_in_trash',
      'SELECT * FROM records WHERE deleted_at IS NOT NULL ORDER BY deleted_date DESC',
    ],
    [
      'favorites_by_type',
      "SELECT * FROM favorites WHERE record_type = 'income' ORDER BY last_used_at DESC",
    ],
    [
      'change_log_by_entity',
      "SELECT * FROM change_log WHERE entity = 'record' AND entity_id = 'a'",
    ],
  ])('uses the index %s without a sort step', async (index, query) => {
    const plan = await driver.all<{ detail: string }>(`EXPLAIN QUERY PLAN ${query}`);
    const text = plan.map(({ detail }) => detail).join('\n');
    expect(text).toContain(index);
    expect(text).not.toContain('TEMP B-TREE');
  });
});
