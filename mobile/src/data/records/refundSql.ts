export const countedRefunds = `(
  SELECT refunds.id, refunds.expense_id, refunds.amount, refunds.local_date, refunds.created_at,
    records.wallet_id, records.currency, records.name, COALESCE(refunds.category_id, records.category_id) AS category_id
  FROM refunds JOIN records ON records.id = refunds.expense_id
  WHERE refunds.deleted_at IS NULL AND refunds.is_counted = 1
)`;
