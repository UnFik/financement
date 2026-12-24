import { DomainError } from '@/domain/errors';
import type { LocalDate } from '@/domain/localDate';

export type AmountProblem = 'not_positive' | 'too_large';
export type NameProblem = 'empty' | 'too_long' | 'taken';
export type PartsProblem = 'too_few' | 'category_twice' | 'not_positive' | 'sum_different';

export interface InputProblems {
  amount?: AmountProblem;
  name?: NameProblem;
  type?: 'fixed';
  wallet?: 'missing';
  destinationWallet?: 'missing' | 'same_wallet';
  category?: 'missing';
  parts?: PartsProblem;
  fee?: AmountProblem;
  date?: 'after_today' | 'after_first_record';
}

export class InputError extends DomainError {
  readonly problems: Readonly<InputProblems>;
  readonly latestDate: LocalDate | null;

  constructor(problems: InputProblems, latestDate: LocalDate | null = null) {
    super('input_invalid');
    this.name = 'InputError';
    this.problems = problems;
    this.latestDate = latestDate;
  }
}

export function throwProblems(problems: InputProblems, latestDate: LocalDate | null = null) {
  const found = Object.values(problems).some((problem) => problem !== undefined);
  if (found) throw new InputError(problems, latestDate);
}
