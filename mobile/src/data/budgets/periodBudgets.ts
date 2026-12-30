import { readBills } from '@/data/bills/billRows';
import { readCategories } from '@/data/categories/categoryRows';
import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { readListedRefunds, type ListedRefund } from '@/data/records/listedRefunds';
import { readNotCounted } from '@/data/records/notCounted';
import { toListed, type ListedRecord } from '@/data/records/recordList';
import { readRecords } from '@/data/records/recordReader';
import { countedRefunds } from '@/data/records/refundSql';
import type { Category } from '@/data/types';
import {
  billBudgets,
  billBudgetTotals,
  billShares,
  categoriesWithOtherExpense,
  usedInPeriod,
  type BillBudget,
  type UserLimit,
} from '@/domain/bills/billLimits';
import { dueStates, type DueState } from '@/domain/bills/dueStates';
import { budgetUse, type BudgetUse } from '@/domain/budgets/budgetUse';
import { tagOf } from '@/domain/budgets/startDayPlan';
import type { MoveMark } from '@/domain/budgets/moveState';
import type { LocalDate } from '@/domain/localDate';
import { money, zeroMoney, type Money } from '@/domain/money';
import { periodAt, type Period } from '@/domain/period';
import { findShown, openPeriods, readBudgetState, type BudgetState } from './budgetState';
import { limitId } from './ids';
import { readPlan } from './rows';

export interface PeriodBudget {
  readonly limitId: string;
  readonly category: Category;
  readonly typed: Money;
  readonly use: BudgetUse;
  readonly isInherited: boolean;
  readonly rule: BillBudget;
  readonly dues: readonly DueState[];
}

export interface PeriodBudgets {
  readonly period: Period;
  readonly current: Period;
  readonly next: Period;
  readonly canChange: boolean;
  readonly budgets: readonly PeriodBudget[];
  readonly total: BudgetUse;
  readonly fromBills: Money;
  readonly marks: readonly MoveMark[];
  readonly duplicates: readonly string[];
}

export interface BudgetRecords {
  readonly records: readonly ListedRecord[];
  readonly refunds: readonly ListedRefund[];
}

const budgetDate = (record: string) =>
  `COALESCE((SELECT due_date FROM bill_payments WHERE record_id = ${record}.id),
     ${record}.local_date)`;

async function readSpending(sql: Sql, { start, end }: Period) {
  const expenses = await sql.all<{
    category_id: string;
    amount: number;
    local_date: LocalDate;
    due_date: LocalDate | null;
  }>(
    `SELECT COALESCE(part.category_id, record.category_id) AS category_id,
       COALESCE(part.amount, record.amount) AS amount, record.local_date, payment.due_date
     FROM present_records AS record LEFT JOIN record_parts AS part ON part.record_id = record.id
       LEFT JOIN bill_payments AS payment ON payment.record_id = record.id
     WHERE record.type = 'expense' AND record.currency = ?
       AND ${budgetDate('record')} BETWEEN ? AND ?`,
    [zeroMoney.currency, start, end],
  );
  const refunds = await sql.all<{ category_id: string; amount: number; local_date: LocalDate }>(
    `SELECT category_id, amount, local_date FROM ${countedRefunds}
     WHERE currency = ? AND local_date BETWEEN ? AND ?`,
    [zeroMoney.currency, start, end],
  );
  return {
    expenses: expenses.map((row) => ({
      categoryId: row.category_id,
      amount: money(row.amount),
      date: row.local_date,
      dueDate: row.due_date,
    })),
    refunds: refunds.map((row) => ({
      categoryId: row.category_id,
      amount: money(row.amount),
      date: row.local_date,
    })),
  };
}

export async function listBudgets(
  sql: Sql,
  state: BudgetState,
  period: Period,
): Promise<PeriodBudget[]> {
  const { expenses, refunds } = await readSpending(sql, period);
  const hasBills = await sql.first('SELECT 1 AS found FROM bills');
  const bills = hasBills ? await readBills(sql) : [];
  const dues = bills.flatMap((bill) => dueStates(bill, period.end));
  const categories = await readCategories(sql, "type = 'expense'");
  const shown = new Map(categories.map(({ id }) => [id, findShown(state, period, id)] as const));
  const limits = [...shown].flatMap(([categoryId, found]): UserLimit[] => {
    if (!found || found.now.isDeleted) return [];
    const { typed, limit } = found.now;
    return [{ categoryId, typed: money(typed), moved: money(limit - typed) }];
  });
  const rules = new Map(
    billBudgets(
      limits,
      billShares(dues, period),
      usedInPeriod(expenses, refunds, period),
      categoriesWithOtherExpense(expenses, period),
    ).map((rule) => [rule.categoryId, rule]),
  );
  return categories.flatMap((category): PeriodBudget[] => {
    const rule = rules.get(category.id);
    if (!rule) return [];
    const found = shown.get(category.id);
    const isOwnRow = found && (rule.typed !== null || !found.isInherited);
    return [
      {
        limitId: isOwnRow ? found.limit.id : limitId(category.id, period.start, tagOf(state.plan)),
        category,
        typed: rule.typed ?? zeroMoney,
        use: budgetUse(rule),
        isInherited: rule.typed !== null && found!.isInherited,
        rule,
        dues: dues.filter(
          ({ categoryId, date, isSkipped }) =>
            categoryId === category.id && !isSkipped && date >= period.start && date <= period.end,
        ),
      },
    ];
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
    const { total, fromBills } = billBudgetTotals(budgets.map(({ rule }) => rule));
    return {
      period,
      current,
      next,
      canChange: period.start === current.start || period.start === next.start,
      budgets,
      total,
      fromBills,
      marks: state.marks,
      duplicates: state.inPeriod(period).duplicates,
    };
  });
}

export async function listBudgetRecords(
  context: DataContext,
  categoryId: string,
  periodStart?: LocalDate,
): Promise<BudgetRecords> {
  return context.database.write(async (sql) => {
    const { changes } = await readPlan(sql);
    const { start, end } = periodAt(periodStart ?? todayOf(context), changes);
    const records = await readRecords(
      sql,
      `EXISTS (SELECT 1 FROM listed_records AS shown WHERE shown.id = r.id)
       AND r.type = 'expense' AND r.currency = ?
       AND ${budgetDate('r')} BETWEEN ? AND ?
       AND (r.category_id = ? OR r.id IN (
         SELECT record_id FROM record_parts WHERE category_id = ?))`,
      [zeroMoney.currency, start, end, categoryId, categoryId],
    );
    const refunds = await readListedRefunds(
      sql,
      'refund.category_id = ? AND refund.currency = ? AND refund.local_date BETWEEN ? AND ?',
      [categoryId, zeroMoney.currency, start, end],
    );
    const notCounted = await readNotCounted(sql);
    return { records: records.map((record) => toListed(record, categoryId, notCounted)), refunds };
  });
}
