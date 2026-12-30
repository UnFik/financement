import type { Sql } from '@/data/database/types';

export async function readNotCounted(sql: Sql): Promise<ReadonlySet<string>> {
  const rows = await sql.all<{ id: string }>(
    `SELECT record_id AS id FROM bill_payments WHERE is_counted = 0
     UNION ALL
     SELECT fee.id FROM bill_payments AS payment
       CROSS JOIN records AS fee ON fee.transfer_id = payment.record_id
       WHERE payment.is_counted = 0`,
  );
  return new Set(rows.map(({ id }) => id));
}
