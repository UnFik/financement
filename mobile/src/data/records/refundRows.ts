import { settleBills } from '@/data/bills/settle';
import { readNotCounted } from './notCounted';
import { readPlaces } from '@/data/budgets/rows';
import type { DataContext } from '@/data/context';
import type { Sql, SqlValue } from '@/data/database/types';
import type { LocalDate } from '@/domain/localDate';
import { money } from '@/domain/money';
import { countedRefundIds } from '@/domain/refunds/countRefunds';
import type { Refund, RefundedExpense } from '@/domain/refunds/refundRules';
import { saveHistory } from './history';
import { readSavedRecord, type SavedRecord } from './recordRows';

export interface RefundValues {
  expense_id: string;
  category_id: string | null;
  amount: number;
  local_date: LocalDate;
  time_zone: string;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  deleted_date: LocalDate | null;
}

export interface RefundRow extends RefundValues {
  id: string;
  is_counted: number;
}

type Writer = Pick<DataContext, 'now' | 'newId'>;

export function readRefunds(sql: Sql, expenseId: string): Promise<RefundRow[]> {
  return sql.all<RefundRow>('SELECT * FROM refunds WHERE expense_id = ? ORDER BY created_at, id', [
    expenseId,
  ]);
}

export function findRefund(sql: Sql, id: string): Promise<RefundRow | null> {
  return sql.first<RefundRow>('SELECT * FROM refunds WHERE id = ?', [id]);
}

export function toExpense({ row, parts }: SavedRecord): RefundedExpense {
  const own = parts.length > 0 ? parts : [{ category_id: row.category_id!, amount: row.amount }];
  return {
    date: row.local_date,
    parts: own.map(({ category_id, amount }) => ({
      categoryId: category_id,
      amount: money(amount, row.currency),
    })),
  };
}

const categoryOfRefund = ({ row, parts }: SavedRecord, refund: RefundRow) =>
  refund.category_id ?? (parts.length > 0 ? null : row.category_id);

export function toRefunds(expense: SavedRecord, rows: readonly RefundRow[]): Refund[] {
  return rows.map((refund) => ({
    categoryId: categoryOfRefund(expense, refund) ?? '',
    amount: money(refund.amount, expense.row.currency),
    date: refund.local_date,
  }));
}

export const activeRefunds = (rows: readonly RefundRow[]) =>
  rows.filter(({ deleted_at }) => deleted_at === null);

const toValues = ({ id, is_counted, ...values }: RefundRow): RefundValues => values;

export async function insertRefund(
  sql: Sql,
  context: Writer,
  id: string,
  values: RefundValues,
): Promise<void> {
  const names = Object.keys(values);
  await sql.run(
    `INSERT INTO refunds (id, ${names.join(', ')}) VALUES (?, ${names.map(() => '?').join(', ')})`,
    [id, ...(Object.values(values) as SqlValue[])],
  );
  await saveHistory(sql, context, { entity: 'refund', id, before: null, after: values });
}

export async function updateRefund(
  sql: Sql,
  context: Writer,
  before: RefundRow,
  changes: Partial<RefundValues>,
): Promise<void> {
  const names = Object.keys(changes) as (keyof typeof changes)[];
  if (names.every((name) => changes[name] === before[name])) return;
  const after: RefundRow = { ...before, ...changes, updated_at: context.now() };
  const changed = [...names, 'updated_at' as const];
  await sql.run(
    `UPDATE refunds SET ${changed.map((name) => `${name} = ?`).join(', ')} WHERE id = ?`,
    [...changed.map((name) => after[name]), before.id],
  );
  await saveHistory(sql, context, {
    entity: 'refund',
    id: before.id,
    before: toValues(before),
    after: toValues(after),
  });
}

async function refundedIds(sql: Sql): Promise<string[]> {
  const rows = await sql.all<{ id: string }>('SELECT DISTINCT expense_id AS id FROM refunds');
  return rows.map(({ id }) => id);
}

export const settlePayments = (sql: Sql) => recountRefunds(sql, []);

export async function recountRefunds(sql: Sql, expenseIds?: readonly string[]): Promise<void> {
  const moved = await settleBills(sql);
  const notCounted = await readNotCounted(sql);
  const places = await readPlaces(sql, 'refund');
  const ids = expenseIds ? new Set([...expenseIds, ...moved]) : await refundedIds(sql);
  for (const expenseId of ids) {
    const rows = await readRefunds(sql, expenseId);
    const expense = rows.length > 0 ? await readSavedRecord(sql, expenseId) : null;
    if (!expense) continue;
    const counted = countedRefundIds(
      toExpense(expense).parts,
      (notCounted.has(expenseId) ? [] : activeRefunds(rows)).map((refund) => ({
        id: refund.id,
        categoryId: categoryOfRefund(expense, refund),
        amount: money(refund.amount, expense.row.currency),
        firstPlace: places.get(refund.id)?.firstPlace ?? null,
        createdAt: refund.created_at,
      })),
    );
    for (const { id, is_counted: before } of rows) {
      const isCounted = counted.has(id) ? 1 : 0;
      if (isCounted === before) continue;
      await sql.run('UPDATE refunds SET is_counted = ? WHERE id = ?', [isCounted, id]);
    }
  }
}
