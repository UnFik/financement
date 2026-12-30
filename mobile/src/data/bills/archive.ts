import { readPlan } from '@/data/budgets/rows';
import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { BillData } from '@/domain/bills/billDues';
import { dueStates } from '@/domain/bills/dueStates';
import { addDays, type LocalDate } from '@/domain/localDate';
import { periodAt, type StartDayHistory } from '@/domain/period';
import { readBills } from './billRows';

type Clock = Pick<DataContext, 'now' | 'timeZone'>;

const OPEN_DUES_DAYS = 3660;
const ALL_DUES_DAYS = 36600;

const duesOf = (bill: BillData, today: LocalDate) =>
  dueStates(bill, addDays(today, OPEN_DUES_DAYS));

const isOnce = ({ values }: BillData) => values.terms.at(-1)!.kind === 'once';

export const billCategories = (bill: BillData, today: LocalDate): ReadonlySet<string | null> =>
  new Set([
    bill.values.terms.at(-1)!.category_id,
    ...duesOf(bill, today)
      .filter(({ isPaid, isSkipped }) => !isPaid && !isSkipped)
      .map(({ categoryId }) => categoryId),
  ]);

export function isActiveBill(bill: BillData, today: LocalDate): boolean {
  if (bill.values.stopped_from !== null) return false;
  if (!isOnce(bill) && bill.values.payments === null) return true;
  return dueStates(bill, addDays(today, ALL_DUES_DAYS)).some(
    ({ isPaid, isSkipped }) => !isPaid && !isSkipped,
  );
}

export function madeByBill(bills: readonly BillData[]): ReadonlyMap<string, 'bill' | 'once'> {
  return new Map(
    bills.flatMap((bill) => {
      const categoryId = bill.values.terms.at(-1)!.category_id;
      if (!bill.values.made_category || categoryId === null) return [];
      return [[categoryId, isOnce(bill) ? 'once' : 'bill'] as const];
    }),
  );
}

async function hasOtherRecord(sql: Sql, categoryId: string, billId: string): Promise<boolean> {
  const found = await sql.first(
    `SELECT 1 AS found FROM records AS record
       LEFT JOIN record_parts AS part ON part.record_id = record.id
     WHERE record.deleted_at IS NULL AND (record.category_id = ?1 OR part.category_id = ?1)
       AND NOT EXISTS (
         SELECT 1 FROM bill_payments WHERE record_id = record.id AND bill_id = ?2)`,
    [categoryId, billId],
  );
  return found !== null;
}

async function endedCategory(
  sql: Sql,
  bills: readonly BillData[],
  bill: BillData,
  { today, changes }: { today: LocalDate; changes: StartDayHistory },
): Promise<string | null> {
  if (!bill.values.made_category || !isOnce(bill)) return null;
  const [due] = duesOf(bill, today);
  if (!due || due.categoryId === null || !due.isPaid) return null;
  if (periodAt(due.date, changes).end >= today) return null;
  const isUsedByBill = bills.some(
    (other) => other.id !== bill.id && billCategories(other, today).has(due.categoryId),
  );
  if (isUsedByBill || (await hasOtherRecord(sql, due.categoryId, bill.id))) return null;
  return due.categoryId;
}

export async function settleArchives(sql: Sql, context: Clock): Promise<void> {
  const isNeeded = await sql.first(
    `SELECT 1 AS found FROM bills WHERE made_category = 1
     UNION SELECT 1 FROM categories WHERE auto_archived = 1`,
  );
  if (!isNeeded) return;
  const bills = await readBills(sql);
  const plan = { today: todayOf(context), changes: (await readPlan(sql)).changes };
  const ended = new Set<string>();
  for (const bill of bills) {
    const categoryId = await endedCategory(sql, bills, bill, plan);
    if (categoryId !== null) ended.add(categoryId);
  }
  const rows = await sql.all<{
    id: string;
    type: string;
    auto_archived: number;
    is_active: number;
  }>(
    `SELECT id, type, auto_archived, archived_at IS NULL AS is_active FROM categories
     WHERE type = 'expense' ORDER BY position, id`,
  );
  let active = rows.filter((row) => row.is_active === 1).length;
  for (const row of rows) {
    const isKept = !ended.has(row.id) || (row.is_active === 1 && active === 1);
    if (!isKept && row.is_active === 1) active -= 1;
    const next = isKept ? 0 : 1;
    if (next === row.auto_archived) continue;
    await sql.run('UPDATE categories SET auto_archived = ? WHERE id = ?', [next, row.id]);
  }
}

export function archiveEndedBudgets(context: DataContext): Promise<void> {
  return context.database.write((sql) => settleArchives(sql, context));
}
