import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { ItemRef } from './outbox';
import type { IncomingChange } from './syncAnswers';

export type ProblemKind = 'damaged' | 'missing' | 'fork' | 'waiting' | 'newer' | 'too_large';

export interface NewProblem {
  readonly id: string;
  readonly kind: ProblemKind;
  readonly phone?: string | null;
  readonly number?: number | null;
  readonly item?: ItemRef;
  readonly kept?: IncomingChange;
}

export const numberProblem = (phone: string, number: number) => `change:${phone}/${number}`;

export async function saveProblem(
  sql: Sql,
  { now }: Pick<DataContext, 'now'>,
  { id, kind, phone = null, number = null, item, kept }: NewProblem,
): Promise<void> {
  await sql.run(
    `INSERT INTO sync_problems (id, kind, phone_id, number, place, type, item_id, kept, found_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       kind = excluded.kind, place = excluded.place, kept = excluded.kept`,
    [
      id,
      kind,
      phone,
      number,
      kept?.place ?? null,
      item?.type ?? null,
      item?.id ?? null,
      kept ? JSON.stringify(kept) : null,
      now(),
    ],
  );
}

export async function readKept(sql: Sql, kinds: readonly ProblemKind[]): Promise<IncomingChange[]> {
  const rows = await sql.all<{ kept: string }>(
    `SELECT kept FROM sync_problems
     WHERE kept IS NOT NULL AND kind IN (SELECT value FROM json_each(?)) ORDER BY place`,
    [JSON.stringify(kinds)],
  );
  return rows.map(({ kept }) => JSON.parse(kept) as IncomingChange);
}
