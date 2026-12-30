import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { saveHistory } from '@/data/records/history';
import type { MonthKey } from '@/domain/bills/billValues';
import {
  takePeriodSkipBack,
  type RoutineData,
  type RoutinePeriodValues,
  type RoutineValues,
} from '@/domain/bills/routines';
import { addMonths, dateOfKey, monthOf, termAt } from '@/domain/bills/schedule';
import { DomainError } from '@/domain/errors';
import type { LocalDate } from '@/domain/localDate';
import { routinePeriodId, routineRecordId } from './ids';

type Writer = Pick<DataContext, 'now' | 'newId'>;

type RoutineRow = Omit<RoutineValues, 'terms'> & { id: string; terms: string };

type PeriodRow = Omit<RoutinePeriodValues, 'is_skipped'> & { is_skipped: number };

const toValues = ({ id: _, terms, ...values }: RoutineRow): RoutineValues => ({
  ...values,
  terms: JSON.parse(terms) as RoutineValues['terms'],
});

const toPeriod = ({ is_skipped, ...values }: PeriodRow): RoutinePeriodValues => ({
  ...values,
  is_skipped: is_skipped === 1,
});

async function readRecordedKeys(
  sql: Sql,
  routineId: string,
  { terms }: RoutineValues,
  today: LocalDate,
): Promise<MonthKey[]> {
  const keys = new Map<string, MonthKey>();
  for (let key = terms[0]!.from; key <= monthOf(today); key = addMonths(key, 1)) {
    keys.set(routineRecordId(routineId, key), key);
  }
  const rows = await sql.all<{ id: string }>(
    `SELECT id FROM records
     WHERE deleted_at IS NULL AND id IN (SELECT value FROM json_each(?))`,
    [JSON.stringify([...keys.keys()])],
  );
  return rows.map(({ id }) => keys.get(id)!).sort();
}

export async function readRoutines(
  sql: Sql,
  today: LocalDate,
  id: string | null = null,
): Promise<RoutineData[]> {
  const rows = await sql.all<RoutineRow>(
    'SELECT * FROM routines WHERE ?1 IS NULL OR id = ?1 ORDER BY created_at, id',
    [id],
  );
  const periods = await sql.all<PeriodRow>(
    `SELECT routine_id, period_key, is_skipped, created_at, updated_at FROM routine_periods
     WHERE ?1 IS NULL OR routine_id = ?1 ORDER BY period_key`,
    [id],
  );
  const routines: RoutineData[] = [];
  for (const row of rows) {
    const values = toValues(row);
    routines.push({
      id: row.id,
      values,
      periods: periods.filter(({ routine_id }) => routine_id === row.id).map(toPeriod),
      recordedKeys: await readRecordedKeys(sql, row.id, values, today),
    });
  }
  return routines;
}

export async function readRoutine(sql: Sql, today: LocalDate, id: string): Promise<RoutineData> {
  const [routine] = await readRoutines(sql, today, id);
  if (!routine) throw new DomainError('routine_not_found');
  return routine;
}

export async function saveRoutineRow(
  sql: Sql,
  context: Writer,
  id: string,
  before: RoutineValues | null,
  after: RoutineValues,
): Promise<void> {
  await sql.run(
    `INSERT INTO routines (id, type, terms, time_zone, stopped_on, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET terms = excluded.terms, stopped_on = excluded.stopped_on,
       updated_at = excluded.updated_at`,
    [
      id,
      after.type,
      JSON.stringify(after.terms),
      after.time_zone,
      after.stopped_on,
      after.created_at,
      after.updated_at,
    ],
  );
  await saveHistory(sql, context, { entity: 'routine', id, before, after });
}

export async function savePeriodRow(
  sql: Sql,
  context: Writer,
  before: RoutinePeriodValues | undefined,
  after: RoutinePeriodValues,
): Promise<void> {
  const { routine_id, period_key, is_skipped, created_at, updated_at } = after;
  const id = routinePeriodId(routine_id, period_key);
  await sql.run(
    `INSERT INTO routine_periods (id, routine_id, period_key, is_skipped, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET is_skipped = excluded.is_skipped,
       updated_at = excluded.updated_at`,
    [id, routine_id, period_key, Number(is_skipped), created_at, updated_at],
  );
  await saveHistory(sql, context, { entity: 'routine_period', id, before: before ?? null, after });
}

export async function takeSkipAwayOfRecord(
  sql: Sql,
  context: Writer,
  recordId: string,
): Promise<void> {
  const rows = await sql.all<PeriodRow>(
    `SELECT routine_id, period_key, is_skipped, created_at, updated_at FROM routine_periods
     WHERE is_skipped = 1`,
  );
  const skipped = rows
    .map(toPeriod)
    .find((row) => routineRecordId(row.routine_id, row.period_key) === recordId);
  if (!skipped) return;
  await savePeriodRow(sql, context, skipped, takePeriodSkipBack(skipped, context.now()));
}

export interface RoutinePeriodOfRecord {
  readonly routineId: string;
  readonly key: MonthKey;
  readonly type: RoutineValues['type'];
  readonly name: string;
  readonly date: LocalDate;
}

export async function readRoutineOfRecord(
  sql: Sql,
  today: LocalDate,
  recordId: string,
): Promise<RoutinePeriodOfRecord | null> {
  for (const { id, values, recordedKeys } of await readRoutines(sql, today)) {
    const key = recordedKeys.find((recorded) => routineRecordId(id, recorded) === recordId);
    if (!key) continue;
    const term = termAt(values.terms, key);
    return {
      routineId: id,
      key,
      type: values.type,
      name: term.name,
      date: dateOfKey(term, key),
    };
  }
  return null;
}
