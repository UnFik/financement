import { readPlan } from '@/data/budgets/rows';
import { readCurrent, warnSince, type CurrentBudget } from '@/data/budgets/warnings';
import type { Sql } from '@/data/database/types';
import type { NewWarning } from '@/data/types';
import { applyItems } from './applyItem';
import type { ItemRef } from './outbox';
import { readState, type SyncContext } from './syncState';

const key = 'syncBudgetsBefore';
const found = new WeakMap<object, readonly NewWarning[]>();

export async function keepBudgets(sql: Sql, context: SyncContext): Promise<void> {
  await sql.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', [
    key,
    JSON.stringify(await readCurrent(sql, context)),
  ]);
}

export async function rememberBudgets(context: SyncContext): Promise<void> {
  await context.database.write(async (sql) => {
    if ((await readState(sql))?.is_joined === 1) await keepBudgets(sql, context);
  });
}

export async function forgetBudgets(sql: Sql): Promise<void> {
  await sql.run('DELETE FROM settings WHERE key = ?', [key]);
}

const isSpending = ({ type }: ItemRef) =>
  type === 'record' || type === 'payment' || type === 'refund' || type === 'warning';

async function followNewPeriods(sql: Sql, context: SyncContext, before: string): Promise<void> {
  if (JSON.stringify(await readPlan(sql)) === before) return;
  if (!(await sql.first('SELECT 1 FROM settings WHERE key = ?', [key]))) return;
  await forgetBudgets(sql);
  await keepBudgets(sql, context);
}

export async function applyReceived(
  sql: Sql,
  context: SyncContext,
  items: readonly ItemRef[],
): Promise<void> {
  if (!items.some(({ type }) => type === 'start_day')) return applyItems(sql, context, items);
  const before = JSON.stringify(await readPlan(sql));
  await applyItems(
    sql,
    context,
    items.filter((item) => !isSpending(item)),
  );
  await followNewPeriods(sql, context, before);
  await applyItems(sql, context, items.filter(isSpending));
}

export async function warnAfterSync(context: SyncContext): Promise<boolean> {
  const { database } = context;
  const warnings = await database.write(async (sql) => {
    const row = await sql.first<{ value: string }>('SELECT value FROM settings WHERE key = ?', [
      key,
    ]);
    if (!row) return [];
    await forgetBudgets(sql);
    const present = new Set((await readCurrent(sql, context)).map(({ limitId }) => limitId));
    const kept = JSON.parse(row.value) as CurrentBudget[];
    const before = kept.filter(({ limitId }) => present.has(limitId));
    return warnSince(sql, context, before, (old, use) => {
      if (use.used.amount > (old?.used.amount ?? 0)) return 'record';
      if (!old) return 'limit_added';
      return use.limit.amount < old.limit.amount ? 'limit_changed' : null;
    });
  });
  if (warnings.length === 0) return false;
  found.set(database, [...(found.get(database) ?? []), ...warnings]);
  return true;
}

export function takeSyncWarnings({
  database,
}: Pick<SyncContext, 'database'>): readonly NewWarning[] {
  const warnings = found.get(database) ?? [];
  found.delete(database);
  return warnings;
}
