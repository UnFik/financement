import { toCategoryLabel, readCategoryRow } from '@/data/categories/categoryRows';
import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { readPhoneNames, readPhoneOfItem, type PhoneOfChange } from '@/data/sync/phoneOfItem';
import type { CategoryLabel, WriteEffects } from '@/data/types';
import { noEffects, writeWithWallets } from '@/data/wallets/walletEffects';
import { DomainError } from '@/domain/errors';
import { addDays, daysBetween, type LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import { RefundError } from '@/domain/refunds/refundErrors';
import { canRefund, refundLeft, refundProblems } from '@/domain/refunds/refundRules';
import {
  activeRefunds,
  findRefund,
  insertRefund,
  readRefunds,
  recountRefunds,
  toExpense,
  toRefunds,
  updateRefund,
  type RefundRow,
} from './refundRows';
import { readSavedRecord, type SavedRecord } from './recordRows';

export interface NewRefund {
  readonly id: string;
  readonly expenseId: string;
  readonly categoryId: string | null;
  readonly amount: Money;
  readonly date: LocalDate;
}

export interface RefundChange {
  readonly id: string;
  readonly amount: Money;
  readonly date: LocalDate;
}

export interface ExpenseRefund extends PhoneOfChange {
  readonly id: string;
  readonly category: CategoryLabel;
  readonly amount: Money;
  readonly date: LocalDate;
  readonly isCounted: boolean;
}

export interface ExpenseRefunds {
  readonly canRefund: boolean;
  readonly left: readonly { readonly category: CategoryLabel; readonly amount: Money }[];
  readonly refunds: readonly ExpenseRefund[];
}

export interface DeletedRefund {
  readonly id: string;
  readonly expenseId: string;
  readonly name: string;
  readonly amount: Money;
  readonly date: LocalDate;
  readonly deletedDate: LocalDate;
  readonly daysLeft: number;
}

const daysInTrash = 30;

const isRefundable = ({ row }: SavedRecord) => row.type === 'expense' && row.transfer_id === null;

async function readExpense(sql: Sql, id: string): Promise<SavedRecord> {
  const expense = await readSavedRecord(sql, id);
  if (!expense) throw new DomainError('record_not_found');
  if (!isRefundable(expense)) throw new DomainError('refund_not_allowed');
  return expense;
}

async function readRefund(sql: Sql, id: string): Promise<RefundRow> {
  const refund = await findRefund(sql, id);
  if (!refund) throw new DomainError('refund_not_found');
  return refund;
}

async function readOthers(sql: Sql, expense: SavedRecord, id: string) {
  const rows = activeRefunds(await readRefunds(sql, expense.row.id));
  return toRefunds(
    expense,
    rows.filter((row) => row.id !== id),
  );
}

function writeRefund(
  sql: Sql,
  context: DataContext,
  expense: SavedRecord,
  write: () => Promise<void>,
): Promise<WriteEffects> {
  const walletIds = [expense.row.wallet_id];
  return writeWithWallets(sql, context, { walletIds }, async () => {
    await write();
    await recountRefunds(sql, [expense.row.id]);
  });
}

export function saveRefund(
  context: DataContext,
  { id, expenseId, categoryId, amount, date }: NewRefund,
): Promise<WriteEffects> {
  return context.database.write(async (sql) => {
    if (await findRefund(sql, id)) return noEffects;
    const expense = await readExpense(sql, expenseId);
    if (expense.row.deleted_at !== null) throw new DomainError('record_not_found');
    const isSplit = expense.parts.length > 0;
    const chosen = categoryId ?? (isSplit ? null : expense.row.category_id);
    const input = { categoryId: chosen, amount, date };
    const others = await readOthers(sql, expense, id);
    const problems = refundProblems(toExpense(expense), others, input, todayOf(context));
    if (problems.length > 0) throw new RefundError(problems);
    const now = context.now();
    return writeRefund(sql, context, expense, () =>
      insertRefund(sql, context, id, {
        expense_id: expenseId,
        category_id: isSplit ? chosen : null,
        amount: amount.amount,
        local_date: date,
        time_zone: context.timeZone(),
        created_at: now,
        updated_at: now,
        deleted_at: null,
        deleted_date: null,
      }),
    );
  });
}

export function changeRefund(
  context: DataContext,
  { id, amount, date }: RefundChange,
): Promise<WriteEffects> {
  return context.database.write(async (sql) => {
    const before = await readRefund(sql, id);
    if (before.deleted_at !== null) throw new DomainError('refund_not_found');
    const expense = await readExpense(sql, before.expense_id);
    const [present] = toRefunds(expense, [before]);
    const input = { categoryId: present!.categoryId, amount, date };
    const others = await readOthers(sql, expense, id);
    const problems = refundProblems(toExpense(expense), others, input, todayOf(context)).filter(
      (found) =>
        !(found.problem === 'more_than_left' && amount.amount <= before.amount) &&
        !(found.problem === 'after_today' && date === before.local_date),
    );
    if (problems.length > 0) throw new RefundError(problems);
    return writeRefund(sql, context, expense, () =>
      updateRefund(sql, context, before, { amount: amount.amount, local_date: date }),
    );
  });
}

export function deleteRefund(context: DataContext, id: string): Promise<WriteEffects> {
  return context.database.write(async (sql) => {
    const before = await readRefund(sql, id);
    if (before.deleted_at !== null) return noEffects;
    const expense = await readExpense(sql, before.expense_id);
    return writeRefund(sql, context, expense, () =>
      updateRefund(sql, context, before, {
        deleted_at: context.now(),
        deleted_date: todayOf(context),
      }),
    );
  });
}

export function restoreRefund(context: DataContext, id: string): Promise<WriteEffects> {
  return context.database.write(async (sql) => {
    const before = await readRefund(sql, id);
    if (before.deleted_date === null) return noEffects;
    if (before.deleted_date <= addDays(todayOf(context), -daysInTrash)) {
      throw new DomainError('refund_not_found');
    }
    const expense = await readExpense(sql, before.expense_id);
    if (expense.row.deleted_at !== null) throw new DomainError('record_not_found');
    const [present] = toRefunds(expense, [before]);
    const others = await readOthers(sql, expense, id);
    const problems = refundProblems(toExpense(expense), others, present!, todayOf(context));
    if (problems.length > 0) throw new RefundError(problems);
    return writeRefund(sql, context, expense, () =>
      updateRefund(sql, context, before, { deleted_at: null, deleted_date: null }),
    );
  });
}

async function readLabel(sql: Sql, id: string) {
  return toCategoryLabel(await readCategoryRow(sql, id));
}

export function getExpenseRefunds(
  context: DataContext,
  expenseId: string,
): Promise<ExpenseRefunds | null> {
  return context.database.write(async (sql) => {
    const expense = await readSavedRecord(sql, expenseId);
    if (!expense || !isRefundable(expense)) return null;
    const rows = activeRefunds(await readRefunds(sql, expenseId));
    const refunds = toRefunds(expense, rows);
    const shape = toExpense(expense);
    const left = [];
    for (const { categoryId, amount } of refundLeft(shape, refunds)) {
      left.push({ category: await readLabel(sql, categoryId), amount });
    }
    const listed: ExpenseRefund[] = [];
    const phoneOf = await readPhoneNames(sql);
    for (const row of rows) {
      const categoryId = row.category_id ?? expense.row.category_id;
      if (categoryId === null) continue;
      listed.push({
        id: row.id,
        category: await readLabel(sql, categoryId),
        amount: money(row.amount, expense.row.currency),
        date: row.local_date,
        isCounted: row.is_counted === 1,
        ...(await readPhoneOfItem(sql, phoneOf, { type: 'refund', id: row.id })),
      });
    }
    return { canRefund: canRefund(shape, refunds), left, refunds: listed };
  });
}

export async function listDeletedRefunds(context: DataContext): Promise<DeletedRefund[]> {
  const rows = await context.database.all<
    RefundRow & { deleted_date: LocalDate; name: string; currency: Money['currency'] }
  >(
    `SELECT refunds.*, records.name, records.currency
     FROM refunds JOIN records ON records.id = refunds.expense_id
     WHERE refunds.deleted_date > ? AND records.deleted_at IS NULL
     ORDER BY refunds.deleted_at DESC, refunds.id DESC`,
    [addDays(todayOf(context), -daysInTrash)],
  );
  return rows.map((row) => ({
    id: row.id,
    expenseId: row.expense_id,
    name: row.name,
    amount: money(row.amount, row.currency),
    date: row.local_date,
    deletedDate: row.deleted_date,
    daysLeft: daysInTrash - Math.max(0, daysBetween(row.deleted_date, todayOf(context))),
  }));
}
