import type { Sql } from '@/data/database/types';
import type { BillData } from '@/domain/bills/billDues';
import { dueOf } from '@/domain/bills/due';
import { dueStates } from '@/domain/bills/dueStates';
import { parseLocalDate, type LocalDate } from '@/domain/localDate';
import { readBills } from './billRows';

const ONLY_DUES_WITH_PAYMENTS = parseLocalDate('2000-01-01');

interface Settled {
  readonly isCounted: number;
  readonly dueDate: LocalDate;
}

function settledOf(bill: BillData): [string, Settled][] {
  const counted = new Set(
    dueStates(bill, ONLY_DUES_WITH_PAYMENTS).flatMap((due) => due.counted.map(({ id }) => id)),
  );
  return bill.payments.map(({ id, values, isInTrash }) => [
    id,
    {
      isCounted: Number(isInTrash || counted.has(id)),
      dueDate: dueOf(bill.values, values.due_key, bill.changes).date,
    },
  ]);
}

export async function settleBills(sql: Sql): Promise<readonly string[]> {
  const rows = await sql.all<{
    id: string;
    record_id: string;
    is_counted: number;
    due_date: LocalDate | null;
  }>('SELECT id, record_id, is_counted, due_date FROM bill_payments');
  if (rows.length === 0) return [];
  const settled = new Map((await readBills(sql)).flatMap(settledOf));
  const changed: string[] = [];
  for (const row of rows) {
    const next = settled.get(row.id);
    if (!next || (next.isCounted === row.is_counted && next.dueDate === row.due_date)) continue;
    await sql.run('UPDATE bill_payments SET is_counted = ?, due_date = ? WHERE id = ?', [
      next.isCounted,
      next.dueDate,
      row.id,
    ]);
    changed.push(row.record_id);
  }
  return changed;
}
