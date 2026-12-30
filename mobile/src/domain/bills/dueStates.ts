import { money, type Money } from '@/domain/money';
import type { LocalDate } from '@/domain/localDate';
import type { BillTerm, MonthKey } from './billValues';
import { billDues, type BillData, type BillDue, type BillPayment } from './billDues';
import { countedPayments } from './countedPayments';
import { termAt } from './schedule';

export interface DueState extends BillDue {
  readonly amount: Money | null;
  readonly isEstimate: boolean;
  readonly counted: readonly BillPayment[];
  readonly paidAmount: Money;
  readonly left: Money | null;
  readonly isPaid: boolean;
  readonly isPartlyPaid: boolean;
}

export interface InstallmentProgress {
  readonly current: number;
  readonly paid: number;
  readonly partly: number;
  readonly open: number;
}

interface PaidDue {
  readonly key: MonthKey;
  readonly amount: number;
}

const typedAmount = ({ ownAmount, isChanging, termAmount }: BillDue) =>
  ownAmount ?? (isChanging ? null : termAmount);

const amountWithPayment = (due: BillDue, first: BillPayment) =>
  typedAmount(due) ?? first.values.total ?? first.amount;

function estimateFor(due: BillDue, terms: readonly BillTerm[], paid: readonly PaidDue[]) {
  const { from } = termAt(terms, due.key);
  const before = paid.filter(({ key }) => key < due.key);
  const newest = before.sort((first, second) => first.key.localeCompare(second.key)).at(-1);
  if (newest && newest.key >= from) return newest.amount;
  return due.termAmount ?? newest?.amount ?? null;
}

export function dueStates(bill: BillData, until: LocalDate): readonly DueState[] {
  const dues = billDues(bill, until).map((due) => {
    const counted = countedPayments(due.payments, (first) => amountWithPayment(due, first));
    const [first] = counted;
    return { due, counted, settled: first ? amountWithPayment(due, first) : null };
  });
  const paid = dues.flatMap(({ due: { key }, settled }) =>
    settled === null ? [] : [{ key, amount: settled }],
  );
  return dues.map(({ due, counted, settled }) => {
    const estimate = due.isChanging ? estimateFor(due, bill.values.terms, paid) : null;
    const amount = settled ?? typedAmount(due) ?? estimate;
    const sum = counted.reduce((total, payment) => total + payment.amount, 0);
    const isPaid = counted.length > 0 && amount !== null && sum >= amount;
    return {
      ...due,
      amount: amount === null ? null : money(amount),
      isEstimate:
        due.isChanging && due.ownAmount === null && counted.length === 0 && amount !== null,
      counted,
      paidAmount: money(sum),
      left: amount === null ? null : money(Math.max(amount - sum, 0)),
      isPaid,
      isPartlyPaid: counted.length > 0 && !isPaid,
    };
  });
}

export function installmentProgress(
  states: readonly DueState[],
  total: number,
): InstallmentProgress {
  const inside = states.filter(({ number }) => number !== null && number <= total);
  const paid = new Set(inside.filter(({ isPaid }) => isPaid).map(({ number }) => number));
  const partly = inside.filter(({ isPartlyPaid }) => isPartlyPaid).length;
  const numbers = Array.from({ length: total }, (_, index) => index + 1);
  return {
    current: numbers.find((number) => !paid.has(number)) ?? total,
    paid: paid.size,
    partly,
    open: total - paid.size - partly,
  };
}

export function smallestPaymentCount(states: readonly DueState[]): number {
  return states.filter(({ counted }) => counted.length > 0).length;
}

export function ownAmountAfterPayment(
  { isChanging, ownAmount }: Pick<BillDue, 'isChanging' | 'ownAmount'>,
  total: number,
): number | null {
  return isChanging && ownAmount !== null ? total : null;
}

export function offersEstimate(categoryId: string | null): boolean {
  return categoryId !== null;
}
