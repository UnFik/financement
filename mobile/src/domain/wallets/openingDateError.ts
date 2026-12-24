import { DomainError } from '@/domain/errors';
import type { LocalDate } from '@/domain/localDate';

export interface LaterOpening {
  readonly walletId: string;
  readonly openingDate: LocalDate;
}

export class OpeningDateError extends DomainError {
  readonly wallets: readonly LaterOpening[];

  constructor(wallets: readonly LaterOpening[]) {
    super('date_before_opening_balance');
    this.name = 'OpeningDateError';
    this.wallets = wallets;
  }
}
