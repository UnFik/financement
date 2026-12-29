import type { DataContext } from '@/data/context';
import type { SqlValue } from '@/data/database/types';
import type { MoneyRecord } from '@/data/types';
import type { LocalDate } from '@/domain/localDate';
import { negateMoney, sumMoney, type Money } from '@/domain/money';
import type { Period } from '@/domain/period';
import { nameContains } from '@/domain/records/names';
import { readRecords } from './recordReader';

export interface RecordFilter {
  readonly search?: string;
  readonly period?: Period | null;
  readonly walletId?: string | null;
  readonly categoryId?: string | null;
}

export interface FixedNames {
  readonly fee: string;
  readonly adjustment: string;
}

export interface ListedRecord {
  readonly record: MoneyRecord;
  readonly shownAmount: Money;
}

export interface RecordDay {
  readonly date: LocalDate;
  readonly total: Money | null;
  readonly records: readonly ListedRecord[];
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

export function toListed(record: MoneyRecord, categoryId: string | null): ListedRecord {
  const part =
    record.kind === 'split'
      ? record.parts.find(({ category }) => category.id === categoryId)
      : undefined;
  const amount = part?.amount ?? record.amount;
  return { record, shownAmount: isExpense(record) ? negateMoney(amount) : amount };
}

function totalOf(records: readonly ListedRecord[]): Money | null {
  const expenses = records.filter(({ record }) => isExpense(record));
  return expenses.length > 0 ? sumMoney(expenses.map(({ shownAmount }) => shownAmount)) : null;
}

function toDays(records: readonly ListedRecord[]): RecordDay[] {
  const days = new Map<LocalDate, ListedRecord[]>();
  for (const listed of records) {
    const { date } = listed.record;
    const day = days.get(date);
    if (day) day.push(listed);
    else days.set(date, [listed]);
  }
  return Array.from(days, ([date, dayRecords]) => ({
    date,
    total: totalOf(dayRecords),
    records: dayRecords,
  }));
}

export async function listRecords(
  { database }: DataContext,
  { search = '', period = null, walletId = null, categoryId = null }: RecordFilter,
  fixedNames: FixedNames,
): Promise<RecordList> {
  const conditions = ['r.deleted_at IS NULL'];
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
  const records = (await readRecords(database, conditions.join(' AND '), params))
    .filter((record) => nameContains(nameOf(record, fixedNames), search))
    .map((record) => toListed(record, categoryId));
  return { count: records.length, total: totalOf(records), days: toDays(records) };
}
