import type { DataContext } from '@/data/context';
import type { Sql, SqlValue } from '@/data/database/types';
import type { MoneyRecord } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import { negateMoney, sumMoney, zeroMoney, type Money } from '@/domain/money';
import type { Period } from '@/domain/period';
import { nameContains } from '@/domain/records/names';
import { readListedRefunds, type ListedRefund } from './listedRefunds';
import { readNotCounted } from './notCounted';
import { readRecords } from './recordReader';

export interface RecordFilter {
  readonly search?: string;
  readonly period?: Period | null;
  readonly walletId?: string | null;
  readonly categoryId?: string | null;
}

export type { ListedRefund };

export interface FixedNames {
  readonly fee: string;
  readonly adjustment: string;
}

export interface ListedRecord {
  readonly record: MoneyRecord;
  readonly shownAmount: Money;
  readonly isCounted: boolean;
}

export interface RecordDay {
  readonly date: LocalDate;
  readonly total: Money | null;
  readonly records: readonly ListedRecord[];
  readonly refunds: readonly ListedRefund[];
}

export interface RecordList {
  readonly count: number;
  readonly total: Money | null;
  readonly days: readonly RecordDay[];
}

const isExpense = ({ kind }: MoneyRecord) =>
  kind === 'expense' || kind === 'split' || kind === 'fee';

function nameOf(record: MoneyRecord, fixedNames: FixedNames): string {
  if (record.kind === 'fee') return fixedNames.fee;
  if (record.kind === 'adjustment') return fixedNames.adjustment;
  return record.name;
}

export function toListed(
  record: MoneyRecord,
  categoryId: string | null,
  notCounted: ReadonlySet<string>,
): ListedRecord {
  const part =
    record.kind === 'split'
      ? record.parts.find(({ category }) => category.id === categoryId)
      : undefined;
  const amount = part?.amount ?? record.amount;
  return {
    record,
    shownAmount: isExpense(record) ? negateMoney(amount) : amount,
    isCounted: !notCounted.has(record.id),
  };
}

function totalOf(records: readonly ListedRecord[]): Money | null {
  const expenses = records.filter(({ record, isCounted }) => isCounted && isExpense(record));
  return expenses.length > 0 ? sumMoney(expenses.map(({ shownAmount }) => shownAmount)) : null;
}

function toDays(records: readonly ListedRecord[], refunds: readonly ListedRefund[]): RecordDay[] {
  const days = new Map<LocalDate, { records: ListedRecord[]; refunds: ListedRefund[] }>();
  const dayOf = (date: LocalDate) => {
    const day = days.get(date) ?? { records: [], refunds: [] };
    days.set(date, day);
    return day;
  };
  for (const listed of records) dayOf(listed.record.date).records.push(listed);
  for (const refund of refunds) dayOf(refund.date).refunds.push(refund);
  return [...days]
    .sort(([first], [second]) => (first < second ? 1 : -1))
    .map(([date, day]) => ({
      date,
      total: day.records.length > 0 ? totalOf(day.records) : zeroMoney,
      ...day,
    }));
}

function filterTotal(
  records: readonly ListedRecord[],
  refunds: readonly ListedRefund[],
): Money | null {
  const expenses = totalOf(records);
  const amounts = refunds.map(({ shownAmount }) => shownAmount);
  if (expenses) amounts.push(expenses);
  return amounts.length > 0 ? sumMoney(amounts) : null;
}

async function findRefunds(
  sql: Sql,
  { search = '', period = null, walletId = null, categoryId = null }: RecordFilter,
) {
  const conditions = ['TRUE'];
  const params: SqlValue[] = [];
  if (period) {
    conditions.push('refund.local_date BETWEEN ? AND ?');
    params.push(period.start, period.end);
  }
  if (walletId !== null) {
    conditions.push('refund.wallet_id = ?');
    params.push(walletId);
  }
  if (categoryId !== null) {
    conditions.push('refund.category_id = ?');
    params.push(categoryId);
  }
  const refunds = await readListedRefunds(sql, conditions.join(' AND '), params);
  return refunds.filter(({ name }) => nameContains(name, search));
}

export async function listRecords(
  { database }: DataContext,
  filter: RecordFilter,
  fixedNames: FixedNames,
): Promise<RecordList> {
  const { search = '', period = null, walletId = null, categoryId = null } = filter;
  const conditions = ['EXISTS (SELECT 1 FROM listed_records AS shown WHERE shown.id = r.id)'];
  const params: SqlValue[] = [];
  if (period) {
    conditions.push('r.local_date BETWEEN ? AND ?');
    params.push(period.start, period.end);
  }
  if (walletId !== null) {
    conditions.push('(r.wallet_id = ? OR r.destination_wallet_id = ?)');
    params.push(walletId, walletId);
  }
  if (categoryId !== null) {
    conditions.push(`(r.category_id = ? OR r.id IN (
      SELECT record_id FROM record_parts WHERE category_id = ?))`);
    params.push(categoryId, categoryId);
  }
  const notCounted = await readNotCounted(database);
  const records = (await readRecords(database, conditions.join(' AND '), params))
    .filter((record) => nameContains(nameOf(record, fixedNames), search))
    .map((record) => toListed(record, categoryId, notCounted));
  const refunds = await findRefunds(database, filter);
  return {
    count: records.length + refunds.length,
    total: filterTotal(records, refunds),
    days: toDays(records, refunds),
  };
}
