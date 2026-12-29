import type { Sql } from '@/data/database/types';
import type { SyncContext } from './syncState';
import { queueItem, type ItemRef } from './outbox';

const localItems = `
  SELECT 'wallet' AS type, id FROM wallets
  UNION ALL
  SELECT 'category', id FROM categories WHERE built_in_key IS NULL OR EXISTS (
    SELECT 1 FROM change_log
    WHERE entity = 'category' AND entity_id = categories.id AND value_before IS NOT NULL
  )
  UNION ALL
  SELECT 'favorite', id FROM favorites
  UNION ALL
  SELECT 'record', id FROM records WHERE transfer_id IS NULL`;

export const readLocalItems = (sql: Sql) => sql.all<ItemRef>(localItems);

export async function savePhoneName(sql: Sql, context: SyncContext): Promise<void> {
  await sql.run(
    `INSERT INTO sync_phones (phone_id, name) SELECT phone_id, phone_name FROM sync_state WHERE true
     ON CONFLICT (phone_id) DO UPDATE SET name = excluded.name`,
  );
  const phone = await sql.first<{ id: string }>('SELECT phone_id AS id FROM sync_state');
  if (phone) await queueItem(sql, context, { type: 'phone', id: phone.id }, true);
}
