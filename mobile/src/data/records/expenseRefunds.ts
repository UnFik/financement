import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { DomainError } from '@/domain/errors';
import { RefundedExpenseError } from '@/domain/refunds/refundErrors';
import { expenseChangeProblems } from '@/domain/refunds/refundRules';
import {
  activeRefunds,
  readRefunds,
  recountRefunds,
  toExpense,
  toRefunds,
  updateRefund,
} from './refundRows';
import { readSavedRecord, type SavedRecord } from './recordRows';

type Writer = Pick<DataContext, 'now' | 'newId'>;

export async function followExpense(sql: Sql, context: Writer, before: SavedRecord): Promise<void> {
  const { id } = before.row;
  const rows = await readRefunds(sql, id);
  if (rows.length === 0) return;
  const after = await readSavedRecord(sql, id);
  if (!after) throw new DomainError('record_not_found');
  const oldExpense = toExpense(before);
  const newExpense = toExpense(after);
  const isSame = JSON.stringify(oldExpense) === JSON.stringify(newExpense);
  const refunds = toRefunds(before, activeRefunds(rows));
  const problems = isSame ? [] : expenseChangeProblems(oldExpense, newExpense, refunds);
  if (problems.length > 0) throw new RefundedExpenseError(problems);
  const isSplit = after.parts.length > 0;
  for (const refund of rows) {
    if (isSplit && before.parts.length === 0 && refund.category_id === null) {
      await updateRefund(sql, context, refund, { category_id: before.row.category_id });
    }
    if (!isSplit && refund.category_id === after.row.category_id) {
      await updateRefund(sql, context, refund, { category_id: null });
    }
  }
  await recountRefunds(sql, [id]);
}

export async function deleteWithExpense(
  sql: Sql,
  context: Writer,
  expenseId: string,
  deletion: { deleted_at: number; deleted_date: SavedRecord['row']['local_date'] },
): Promise<void> {
  for (const refund of activeRefunds(await readRefunds(sql, expenseId))) {
    await updateRefund(sql, context, refund, deletion);
  }
  await recountRefunds(sql, [expenseId]);
}

export async function restoreWithExpense(
  sql: Sql,
  context: Writer,
  expenseId: string,
  deletedAt: number,
): Promise<void> {
  const rows = await readRefunds(sql, expenseId);
  for (const refund of rows.filter(({ deleted_at }) => deleted_at === deletedAt)) {
    await updateRefund(sql, context, refund, { deleted_at: null, deleted_date: null });
  }
  await recountRefunds(sql, [expenseId]);
}
