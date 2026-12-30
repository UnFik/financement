import { DomainError } from '@/domain/errors';
import type { LocalDate } from '@/domain/localDate';
import type { Money } from '@/domain/money';

export class PaymentOverLeftError extends DomainError {
  readonly left: Money;

  constructor(left: Money) {
    super('payment_over_left');
    this.name = 'PaymentOverLeftError';
    this.left = left;
  }
}

export class DuePaidError extends DomainError {
  readonly dueName: string;
  readonly dueDate: LocalDate;

  constructor(dueName: string, dueDate: LocalDate) {
    super('due_paid');
    this.name = 'DuePaidError';
    this.dueName = dueName;
    this.dueDate = dueDate;
  }
}
