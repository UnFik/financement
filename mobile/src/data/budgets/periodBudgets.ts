import { readCategories } from '@/data/categories/categoryRows';
import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { toListed, type ListedRecord } from '@/data/records/recordList';
import { readRecords } from '@/data/records/recordReader';
import type { Category } from '@/data/types';
import { budgetUse, totalUse, usedByCategory, type BudgetUse } from '@/domain/budgets/budgetUse';
import type { MoveMark } from '@/domain/budgets/moveState';
import type { LocalDate } from '@/domain/localDate';
import { money, zeroMoney, type Money } from '@/domain/money';
import { periodAt, type Period } from '@/domain/period';
import { findShown, openPeriods, readBudgetState, type BudgetState } from './budgetState';
import { readPlan } from './rows';

export interface PeriodBudget {
  readonly limitId: string;
  readonly category: Category;
  readonly typed: Money;
  readonly use: BudgetUse;
  readonly isInherited: boolean;
}

export interface PeriodBudgets {
  readonly period: Period;
  readonly current: Period;
  readonly next: Period;
  readonly canChange: boolean;
  readonly budgets: readonly PeriodBudget[];
  readonly total: BudgetUse;
  readonly marks: readonly MoveMark[];
  readonly duplicates: readonly string[];
}

async function readUsed(sql: Sql, { start, end }: Period) {
  const expenses = await sql.all<{ category_id: string; amount: number }>(
    `SELECT COALESCE(part.category_id, record.category_id) AS category_id,
       COALESCE(part.amount, record.amount) AS amount
     FROM records AS record LEFT JOIN record_parts AS part ON part.record_id = record.id
     WHERE record.deleted_at IS NULL AND record.type = 'expense' AND record.currency = ?
       AND record.local_date BETWEEN ? AND ?`,
    [zeroMoney.currency, start, end],
  );
  const refunds = await sql.all<{ category_id: string; amount: number }>(
    `SELECT COALESCE(refund.category_id, record.category_id) AS category_id, refund.amount
     FROM refunds AS refund JOIN records AS record ON record.id = refund.expense_id
     WHERE refund.deleted_at IS NULL AND refund.is_counted = 1 AND record.currency = ?
       AND refund.local_date BETWEEN ? AND ?`,
    [zeroMoney.currency, start, end],
  );
  const toPart = (row: { category_id: string; amount: number }) => ({
    categoryId: row.category_id,
    amount: money(row.amount),
  });
  return usedByCategory(expenses.map(toPart), refunds.map(toPart));
}

export async function listBudgets(
  sql: Sql,
  state: BudgetState,
  period: Period,
): Promise<PeriodBudget[]> {
  const used = await readUsed(sql, period);
  const categories = await readCategories(sql, "type = 'expense'");
  return categories.flatMap((category): PeriodBudget[] => {
    const found = findShown(state, period, category.id);
    if (!found || found.now.isDeleted) return [];
    const { limit, isInherited, now } = found;
    const use = budgetUse({ limit: money(now.limit), used: used.get(category.id) ?? zeroMoney });
    return [{ limitId: limit.id, category, typed: money(now.typed), use, isInherited }];
  });
}

export function getPeriodBudgets(
  context: DataContext,
  periodStart?: LocalDate,
): Promise<PeriodBudgets> {
  return context.database.write(async (sql) => {
    const state = await readBudgetState(sql);
    const { current, next } = openPeriods(state.plan, todayOf(context));
    const period = periodStart ? periodAt(periodStart, state.plan.changes) : current;
    const budgets = await listBudgets(sql, state, period);
    return {
      period,
      current,
      next,
      canChange: period.start === current.start || period.start === next.start,
      budgets,
      total: totalUse(budgets.map(({ use }) => use)),
      marks: state.marks,
      duplicates: state.inPeriod(period).duplicates,
    };
  });
}

export async function listBudgetRecords(
  context: DataContext,
  categoryId: string,
  periodStart?: LocalDate,
): Promise<ListedRecord[]> {
  return context.database.write(async (sql) => {
    const { changes } = await readPlan(sql);
    const { start, end } = periodAt(periodStart ?? todayOf(context), changes);
    const records = await readRecords(
      sql,
      `r.deleted_at IS NULL AND r.type = 'expense' AND r.currency = ?
       AND r.local_date BETWEEN ? AND ?
       AND (r.category_id = ? OR r.id IN (
         SELECT record_id FROM record_parts WHERE category_id = ?))`,
      [zeroMoney.currency, start, end, categoryId, categoryId],
    );
    return records.map((record) => toListed(record, categoryId));
  });
}
