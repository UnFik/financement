import type { Sql } from '@/data/database/types';
import { readCategoryRow, toCategoryLabel } from '@/data/categories/categoryRows';
import { activeRefunds, readRefunds, type RefundValues } from '@/data/records/refundRows';
import type { CategoryLabel } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import { changeTimeOf } from '@/domain/sync/values';
import {
  commonAmountBefore,
  readDeletingPhone,
  readSmallerAmount,
  type ExpenseChange,
} from './changeFacts';
import type { ItemRef } from './outbox';
import { readPhoneOfItem, type PhoneOf, type PhoneOfChange } from './phoneOfItem';
import { distinct, readQuestions, type BudgetItem } from './questions';
import type { KnownVersions } from './versionRows';

export type RefundVersionOption = PhoneOfChange & {
  readonly id: string;
  readonly amount: Money;
  readonly date: LocalDate;
  readonly isDeleted: boolean;
  readonly time: number | null;
};

export type QuestionRefund = PhoneOfChange & {
  readonly id: string;
  readonly amount: Money;
  readonly date: LocalDate;
  readonly isCounted: boolean;
  readonly time: number | null;
};

interface RefundedExpenseSummary {
  readonly id: string;
  readonly expenseId: string;
  readonly name: string;
  readonly amount: Money;
  readonly category: CategoryLabel | null;
  readonly time: number | null;
  readonly refunds: readonly QuestionRefund[];
}

export type RefundQuestion =
  | {
      readonly kind: 'refund';
      readonly id: string;
      readonly expenseId: string;
      readonly shownId: string;
      readonly previousAmount: Money | null;
      readonly options: readonly RefundVersionOption[];
    }
  | (RefundedExpenseSummary &
      ExpenseChange & { readonly kind: 'refunds'; readonly options: readonly never[] })
  | (RefundedExpenseSummary & {
      readonly kind: 'refunded_deletion';
      readonly deletedBy: PhoneOfChange | null;
      readonly options: readonly { readonly id: string }[];
    });

interface Expense {
  readonly id: string;
  readonly name: string;
  readonly amount: number;
  readonly currency: Money['currency'];
  readonly category_id: string | null;
  readonly updated_at: number;
  readonly deleted_at: number | null;
}

const versionQuestions = (sql: Sql) => readQuestions<BudgetItem>(sql, ['refund']);

const deletedExpenses = (sql: Sql) =>
  sql.all<Expense>(
    `SELECT id, name, amount, currency, category_id, updated_at, deleted_at FROM records
     WHERE deleted_at IS NOT NULL AND EXISTS (
       SELECT 1 FROM refunds WHERE expense_id = records.id AND refunds.deleted_at IS NULL
     ) ORDER BY local_date, id`,
  );

const overRefunded = (sql: Sql) =>
  sql.all<Expense>(
    `SELECT id, name, amount, currency, category_id, updated_at, deleted_at FROM records
     WHERE EXISTS (
       SELECT 1 FROM refunds
       WHERE expense_id = records.id AND refunds.deleted_at IS NULL AND is_counted = 0
     ) ORDER BY local_date, id`,
  );

export async function listRefundQuestionItems(sql: Sql): Promise<ItemRef[]> {
  const versions = (await versionQuestions(sql)).map(({ item }) => item);
  const expenses = [...(await deletedExpenses(sql)), ...(await overRefunded(sql))];
  return [...versions, ...expenses.map(({ id }) => ({ type: 'record' as const, id }))];
}

async function toSummary(sql: Sql, phoneOf: PhoneOf, expense: Expense) {
  const { id, name, amount, currency, category_id: categoryId } = expense;
  const category = categoryId && toCategoryLabel(await readCategoryRow(sql, categoryId));
  const refunds: QuestionRefund[] = [];
  for (const row of activeRefunds(await readRefunds(sql, id))) {
    refunds.push({
      id: row.id,
      amount: money(row.amount, currency),
      date: row.local_date,
      isCounted: row.is_counted === 1,
      time: changeTimeOf(row),
      ...(await readPhoneOfItem(sql, phoneOf, { type: 'refund', id: row.id })),
    });
  }
  return {
    expenseId: id,
    name,
    amount: money(amount, currency),
    category: category || null,
    time: changeTimeOf(expense),
    refunds,
  };
}

function toVersionQuestion(
  phoneOf: PhoneOf,
  { item, known }: { item: BudgetItem; known: KnownVersions },
): RefundQuestion[] {
  const { shown, open } = known.resolution;
  if (!shown) return [];
  const options = distinct(open).flatMap(({ id, phone, key }): RefundVersionOption[] => {
    const values = known.contents.get(id)?.values as RefundValues | null | undefined;
    if (!values) return [];
    return [
      {
        id,
        amount: money(values.amount),
        date: values.local_date,
        isDeleted: key === 'deleted',
        time: changeTimeOf(values),
        ...phoneOf(phone),
      },
    ];
  });
  const values = known.contents.get(shown.id)?.values as RefundValues | null | undefined;
  if (!values) return [];
  const shownId = distinct(open).find(({ key }) => key === shown.key)?.id ?? shown.id;
  const before = commonAmountBefore(known);
  return [
    {
      kind: 'refund',
      id: item.id,
      expenseId: values.expense_id,
      shownId,
      previousAmount: before === null ? null : money(before),
      options,
    },
  ];
}

export async function readRefundQuestions(sql: Sql, phoneOf: PhoneOf): Promise<RefundQuestion[]> {
  const questions = (await versionQuestions(sql)).flatMap((question) =>
    toVersionQuestion(phoneOf, question),
  );
  for (const expense of await deletedExpenses(sql)) {
    const summary = await toSummary(sql, phoneOf, expense);
    const ids = summary.refunds.map(({ id }) => id).join(',');
    questions.push({
      kind: 'refunded_deletion',
      id: `deletion:${expense.id}`,
      ...summary,
      deletedBy: await readDeletingPhone(sql, phoneOf, { type: 'record', id: expense.id }),
      options: [{ id: `keep:${ids}` }, { id: `delete:${ids}` }],
    });
  }
  for (const expense of await overRefunded(sql)) {
    const summary = await toSummary(sql, phoneOf, expense);
    const change = await readSmallerAmount(
      sql,
      phoneOf,
      { type: 'record', id: expense.id },
      expense,
    );
    questions.push({
      kind: 'refunds',
      id: `refunds:${expense.id}`,
      ...summary,
      ...change,
      options: [],
    });
  }
  return questions;
}
