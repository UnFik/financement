export type DomainErrorCode =
  | 'adjustment_fixed'
  | 'amount_invalid'
  | 'amount_out_of_range'
  | 'bill_not_found'
  | 'category_archived'
  | 'category_in_bill'
  | 'category_not_found'
  | 'currency_mismatch'
  | 'database_newer'
  | 'database_unreadable'
  | 'date_before_opening_balance'
  | 'date_invalid'
  | 'due_fixed'
  | 'due_not_found'
  | 'due_paid'
  | 'payment_over_left'
  | 'period_not_waiting'
  | 'routine_not_found'
  | 'encryption_missing'
  | 'favorite_not_found'
  | 'fee_follows_transfer'
  | 'input_invalid'
  | 'key_store_unavailable'
  | 'last_active_category'
  | 'migration_failed'
  | 'period_fixed'
  | 'record_not_found'
  | 'record_type_fixed'
  | 'refund_invalid'
  | 'refund_not_allowed'
  | 'refund_not_found'
  | 'refunds_block_change'
  | 'start_day_invalid'
  | 'time_zone_invalid'
  | 'transaction_ended'
  | 'wallet_archived'
  | 'wallet_not_empty'
  | 'wallet_not_found';

export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode) {
    super(code);
    this.name = 'DomainError';
    this.code = code;
  }
}

export function hasErrorCode(error: unknown, code: DomainErrorCode) {
  return error instanceof DomainError && error.code === code;
}
