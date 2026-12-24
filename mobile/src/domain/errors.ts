export type DomainErrorCode =
  | 'amount_invalid'
  | 'amount_out_of_range'
  | 'currency_mismatch'
  | 'database_newer'
  | 'database_unreadable'
  | 'date_invalid'
  | 'encryption_missing'
  | 'input_invalid'
  | 'key_store_unavailable'
  | 'migration_failed'
  | 'start_day_invalid'
  | 'time_zone_invalid'
  | 'transaction_ended'
  | 'wallet_archived'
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
