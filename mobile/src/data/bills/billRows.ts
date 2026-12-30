import { readPlaces } from '@/data/budgets/rows';
import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { saveHistory } from '@/data/records/history';
import type { BillData, BillPayment } from '@/domain/bills/billDues';
import { dueOf } from '@/domain/bills/due';
import { dueStates, type DueState } from '@/domain/bills/dueStates';
import type { BillValues, DueValues, MonthKey, PaymentValues } from '@/domain/bills/billValues';
import { addDays, type LocalDate } from '@/domain/localDate';
import { DomainError } from '@/domain/errors';
import { dueId } from './ids';

type Writer = Pick<DataContext, 'now' | 'newId'>;

const MOVED_DATE_MARGIN_DAYS = 366;

type BillRow = Omit<BillValues, 'terms' | 'made_category'> & {
  id: string;
  terms: string;
  made_category: number;
};

interface DueRow {
  bill_id: string;
  due_key: MonthKey;
  changes: string;
  is_skipped: number;
  created_at: number;
  updated_at: number;
}

interface PaymentRow {
  id: string;
  bill_id: string;
  due_key: MonthKey;
  record_id: string;
  total: number | null;
  known: string;
  created_at: number;
  amount: number;
  local_date: LocalDate;
  deleted_at: number | null;
}

const toValues = ({ id: _, terms, made_category, ...values }: BillRow): BillValues => ({
  ...values,
  terms: JSON.parse(terms) as BillValues['terms'],
  made_category: made_category === 1,
});

const toDue = ({ changes, is_skipped, ...values }: DueRow): DueValues => ({
  ...(JSON.parse(changes) as object),
  ...values,
  is_skipped: is_skipped === 1,
});

const toPayment = (
  { id, amount, local_date, deleted_at, known, ...values }: PaymentRow,
  firstPlace: number | null,
): BillPayment => ({
  id,
  values: { ...values, known: JSON.parse(known) as string[] },
  amount: Math.abs(amount),
  paidOn: local_date,
  isInTrash: deleted_at !== null,
  firstPlace,
});

export async function readBills(sql: Sql, id: string | null = null): Promise<BillData[]> {
  const bills = await sql.all<BillRow>(
    'SELECT * FROM bills WHERE ?1 IS NULL OR id = ?1 ORDER BY created_at, id',
    [id],
  );
  const dues = await sql.all<DueRow>(
    `SELECT bill_id, due_key, changes, is_skipped, created_at, updated_at FROM bill_dues
     WHERE ?1 IS NULL OR bill_id = ?1 ORDER BY due_key`,
    [id],
  );
  const payments = await sql.all<PaymentRow>(
    `SELECT payment.id, payment.bill_id, payment.due_key, payment.record_id, payment.total,
       payment.known, payment.created_at, record.amount, record.local_date, record.deleted_at
     FROM bill_payments AS payment JOIN records AS record ON record.id = payment.record_id
     WHERE ?1 IS NULL OR payment.bill_id = ?1 ORDER BY payment.created_at, payment.id`,
    [id],
  );
  const places = payments.length > 0 ? await readPlaces(sql, 'payment') : null;
  return bills.map((row) => ({
    id: row.id,
    values: toValues(row),
    changes: dues.filter(({ bill_id }) => bill_id === row.id).map(toDue),
    payments: payments
      .filter(({ bill_id }) => bill_id === row.id)
      .map((payment) => toPayment(payment, places?.get(payment.id)?.firstPlace ?? null)),
  }));
}

export async function readBill(sql: Sql, id: string): Promise<BillData> {
  const [bill] = await readBills(sql, id);
  if (!bill) throw new DomainError('bill_not_found');
  return bill;
}

export async function saveBillRow(
  sql: Sql,
  context: Writer,
  id: string,
  before: BillValues | null,
  after: BillValues,
): Promise<void> {
  await sql.run(
    `INSERT INTO bills
       (id, terms, payments, made_category, stopped_from, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET terms = excluded.terms, payments = excluded.payments,
       made_category = excluded.made_category, stopped_from = excluded.stopped_from,
       updated_at = excluded.updated_at`,
    [
      id,
      JSON.stringify(after.terms),
      after.payments,
      Number(after.made_category),
      after.stopped_from,
      after.created_at,
      after.updated_at,
    ],
  );
  await saveHistory(sql, context, { entity: 'bill', id, before, after });
}

export async function saveDueRow(
  sql: Sql,
  context: Writer,
  before: DueValues | undefined,
  after: DueValues,
): Promise<void> {
  const { bill_id, due_key, is_skipped, created_at, updated_at, ...changes } = after;
  const id = dueId(bill_id, due_key);
  await sql.run(
    `INSERT INTO bill_dues (id, bill_id, due_key, changes, is_skipped, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET changes = excluded.changes, is_skipped = excluded.is_skipped,
       updated_at = excluded.updated_at`,
    [id, bill_id, due_key, JSON.stringify(changes), Number(is_skipped), created_at, updated_at],
  );
  await saveHistory(sql, context, { entity: 'due', id, before: before ?? null, after });
}

export function readDue({ values, changes, ...bill }: BillData, key: MonthKey): DueState {
  const until = addDays(dueOf(values, key, changes).date, MOVED_DATE_MARGIN_DAYS);
  const states = dueStates({ values, changes, ...bill }, until);
  const due = states.find((state) => state.key === key);
  if (!due) throw new DomainError('due_not_found');
  return due;
}

export const ownChange = ({ changes }: BillData, key: MonthKey) =>
  changes.find(({ due_key }) => due_key === key);

export async function readPaymentLink(sql: Sql, recordId: string) {
  return sql.first<{ id: string; bill_id: string; due_key: MonthKey; total: number | null }>(
    'SELECT id, bill_id, due_key, total FROM bill_payments WHERE record_id = ?',
    [recordId],
  );
}

export async function insertPayment(
  sql: Sql,
  context: Writer,
  id: string,
  values: PaymentValues,
): Promise<void> {
  const { bill_id, due_key, record_id, total, known, created_at } = values;
  await sql.run(
    `INSERT INTO bill_payments (id, bill_id, due_key, record_id, total, known, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, bill_id, due_key, record_id, total, JSON.stringify(known), created_at],
  );
  await saveHistory(sql, context, { entity: 'payment', id, before: null, after: values });
}
