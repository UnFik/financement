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
  SELECT 'record', id FROM records WHERE transfer_id IS NULL
  UNION ALL
  SELECT 'bill', id FROM bills
  UNION ALL
  SELECT 'due', id FROM bill_dues
  UNION ALL
  SELECT 'payment', id FROM bill_payments
  UNION ALL
  SELECT 'routine', id FROM routines
  UNION ALL
  SELECT 'routine_period', id FROM routine_periods
  UNION ALL
  SELECT 'refund', id FROM refunds
  UNION ALL
  SELECT 'start_day', id FROM start_day
  UNION ALL
  SELECT 'limit', id FROM limits
  UNION ALL
  SELECT 'move', id FROM limit_moves
  UNION ALL
  SELECT 'warning', id FROM budget_warnings`;

export const readLocalItems = (sql: Sql) => sql.all<ItemRef>(localItems);

export async function savePhoneName(sql: Sql, context: SyncContext): Promise<void> {
  await sql.run(
    `INSERT INTO sync_phones (phone_id, name) SELECT phone_id, phone_name FROM sync_state WHERE true
     ON CONFLICT (phone_id) DO UPDATE SET name = excluded.name`,
  );
  const phone = await sql.first<{ id: string }>('SELECT phone_id AS id FROM sync_state');
  if (phone) await queueItem(sql, context, { type: 'phone', id: phone.id }, true);
}
