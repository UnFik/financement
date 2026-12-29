import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { HistoryEntity, HistoryRow, HistoryValue } from '@/data/types';

interface Change {
  entity: HistoryEntity;
  id: string;
  before: object | null;
  after: object | null;
}

const toText = (value: object | null) => (value ? JSON.stringify(value) : null);
const toValue = (text: string | null) => (text ? (JSON.parse(text) as HistoryValue) : null);

export async function saveHistory(
  sql: Sql,
  context: Pick<DataContext, 'now' | 'newId'>,
  { entity, id, before, after }: Change,
): Promise<void> {
  await sql.run(
    `INSERT INTO change_log (entry_id, entity, entity_id, changed_at, value_before, value_after)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [context.newId(), entity, id, context.now(), toText(before), toText(after)],
  );
}

export async function listHistory(
  { database }: DataContext,
  entity: HistoryEntity,
  id: string,
): Promise<HistoryRow[]> {
  const rows = await database.all<{
    id: number;
    changed_at: number;
    value_before: string | null;
    value_after: string | null;
  }>(
    `SELECT id, changed_at, value_before, value_after FROM change_log
     WHERE entity = ? AND entity_id = ? ORDER BY id`,
    [entity, id],
  );
  return rows.map((row) => ({
    id: row.id,
    entity,
    entityId: id,
    changedAt: row.changed_at,
    valueBefore: toValue(row.value_before),
    valueAfter: toValue(row.value_after),
  }));
}
