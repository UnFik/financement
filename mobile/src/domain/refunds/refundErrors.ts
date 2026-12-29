import { DomainError } from '@/domain/errors';
import type { ExpenseChangeProblem, RefundProblem } from './refundRules';

export class RefundError extends DomainError {
  readonly problems: readonly RefundProblem[];

  constructor(problems: readonly RefundProblem[]) {
    super('refund_invalid');
    this.name = 'RefundError';
    this.problems = problems;
  }
}

export class RefundedExpenseError extends DomainError {
  readonly problems: readonly ExpenseChangeProblem[];

  constructor(problems: readonly ExpenseChangeProblem[]) {
    super('refunds_block_change');
    this.name = 'RefundedExpenseError';
    this.problems = problems;
  }
}
