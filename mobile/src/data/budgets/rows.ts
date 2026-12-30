import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { saveHistory } from '@/data/records/history';
import type { SyncedType } from '@/data/sync/outbox';
import { readAllVersions } from '@/data/sync/versionRows';
import type {
  LimitValues,
  MoveValues,
  PlacedLimit,
  PlacedMove,
} from '@/domain/budgets/budgetValues';
import { emptyPlan, type PlanStep, type StartDayPlan } from '@/domain/budgets/startDayPlan';
import type { LocalDate } from '@/domain/localDate';
import type { StartDayHistory } from '@/domain/period';

type Writer = Pick<DataContext, 'now' | 'newId'>;

type LimitRow = Omit<LimitValues, 'moves' | 'without'> & {
  id: string;
  moves: string;
  without: string;
};

type MoveRow = Omit<MoveValues, 'bases' | 'over' | 'instead_of' | 'is_based_again'> & {
  id: string;
  bases: string;
  over: string;
  instead_of: string;
  is_based_again: number;
};

export interface StoredChange {
  start_day: number;
  from: LocalDate;
  transition_start: LocalDate;
}

export interface Places {
  readonly place: number | null;
  readonly firstPlace: number | null;
}

const noPlaces: Places = { place: null, firstPlace: null };

export async function readPlaces(
  sql: Sql,
  type: 'limit' | 'move' | 'refund' | 'payment',
): Promise<ReadonlyMap<string, Places>> {
  const items = await sql.all<{ id: string }>(
    'SELECT DISTINCT item_id AS id FROM sync_versions WHERE type = ?',
    [type],
  );
  if (items.length === 0) return new Map();
  const edited = await sql.all<{ id: string }>(
    'SELECT item_id AS id FROM sync_outbox WHERE type = ?',
    [type],
  );
  const unsent = new Set(edited.map(({ id }) => id));
  const known = await readAllVersions(
    sql,
    items.map(({ id }) => ({ type: type as SyncedType, id })),
  );
  return new Map(
    [...known.values()].map(({ versions, resolution }, index) => {
      const placed = versions.flatMap(({ place }) => (place === null ? [] : [place]));
      return [
        items[index]!.id,
        {
          place: unsent.has(items[index]!.id) ? null : (resolution.shown?.place ?? null),
          firstPlace: placed.length > 0 ? Math.min(...placed) : null,
        },
      ];
    }),
  );
}

export async function readLimits(sql: Sql): Promise<PlacedLimit[]> {
  const places = await readPlaces(sql, 'limit');
  const rows = await sql.all<LimitRow>('SELECT * FROM limits ORDER BY created_at, id');
  return rows.map(({ id, moves, without, ...values }) => ({
    id,
    values: {
      ...values,
      moves: JSON.parse(moves) as string[],
      without: JSON.parse(without) as string[],
    },
    ...(places.get(id) ?? noPlaces),
  }));
}

export async function readMoves(sql: Sql): Promise<PlacedMove[]> {
  const places = await readPlaces(sql, 'move');
  const rows = await sql.all<MoveRow>('SELECT * FROM limit_moves ORDER BY created_at, id');
  return rows.map(({ id, bases, over, instead_of, is_based_again, ...values }) => ({
    id,
    values: {
      ...values,
      bases: JSON.parse(bases) as MoveValues['bases'],
      over: JSON.parse(over) as MoveValues['over'],
      instead_of: JSON.parse(instead_of) as string[],
      is_based_again: is_based_again === 1,
    },
    ...(places.get(id) ?? noPlaces),
  }));
}

export const toChanges = (stored: readonly StoredChange[]): StartDayHistory =>
  stored.map((change) => ({
    startDay: change.start_day,
    from: change.from,
    transitionStart: change.transition_start,
  }));

export async function readPlan(sql: Sql): Promise<StartDayPlan> {
  const row = await sql.first<{ changes: string; steps: string }>(
    'SELECT changes, steps FROM start_day',
  );
  if (!row) return emptyPlan;
  return {
    changes: toChanges(JSON.parse(row.changes) as StoredChange[]),
    steps: JSON.parse(row.steps) as PlanStep[],
  };
}

export async function saveLimitRow(
  sql: Sql,
  context: Writer,
  id: string,
  before: LimitValues | null,
  after: LimitValues,
): Promise<void> {
  await sql.run(
    `INSERT INTO limits
       (id, category_id, period_start, tag, made_in, amount, moves, without,
        created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET amount = excluded.amount, moves = excluded.moves,
       without = excluded.without, updated_at = excluded.updated_at,
       deleted_at = excluded.deleted_at`,
    [
      id,
      after.category_id,
      after.period_start,
      after.tag,
      after.made_in,
      after.amount,
      JSON.stringify(after.moves),
      JSON.stringify(after.without),
      after.created_at,
      after.updated_at,
      after.deleted_at,
    ],
  );
  await saveHistory(sql, context, { entity: 'limit', id, before, after });
}
