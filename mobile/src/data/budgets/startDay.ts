import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { saveHistory } from '@/data/records/history';
import { changeStartDay, type StartDayPlan } from '@/domain/budgets/startDayPlan';
import { selectedStartDay } from '@/domain/period';
import { planTag, startDayId } from './ids';
import { readPlan } from './rows';

const toValues = ({ changes, steps }: StartDayPlan, updatedAt: number) => ({
  changes: changes.map(({ startDay, from, transitionStart }) => ({
    start_day: startDay,
    from,
    transition_start: transitionStart,
  })),
  steps,
  updated_at: updatedAt,
});

async function readUpdatedAt(sql: Sql): Promise<number | null> {
  const row = await sql.first<{ updated_at: number }>('SELECT updated_at FROM start_day');
  return row?.updated_at ?? null;
}

async function writePlan(
  sql: Sql,
  context: DataContext,
  before: StartDayPlan,
  after: StartDayPlan,
) {
  const id = startDayId();
  const updatedAt = await readUpdatedAt(sql);
  const values = toValues(after, context.now());
  await sql.run(
    `INSERT INTO start_day (id, changes, steps, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET changes = excluded.changes, steps = excluded.steps,
       updated_at = excluded.updated_at`,
    [id, JSON.stringify(values.changes), JSON.stringify(values.steps), values.updated_at],
  );
  await saveHistory(sql, context, {
    entity: 'start_day',
    id,
    before: updatedAt === null ? null : toValues(before, updatedAt),
    after: values,
  });
}

export function saveStartDay(context: DataContext, startDay: number): Promise<void> {
  return context.database.write(async (sql) => {
    const before = await readPlan(sql);
    const after = changeStartDay(before, startDay, todayOf(context), planTag);
    if (after) await writePlan(sql, context, before, after);
  });
}

export async function getStartDay({ database }: DataContext): Promise<number> {
  return selectedStartDay((await readPlan(database)).changes);
}
