import type { BillPayment } from './billDues';

const place = ({ firstPlace }: BillPayment) => firstPlace ?? Number.POSITIVE_INFINITY;

function inOrder(first: BillPayment, second: BillPayment) {
  if (place(first) !== place(second)) return place(first) < place(second) ? -1 : 1;
  return first.values.created_at - second.values.created_at || first.id.localeCompare(second.id);
}

export function countedPayments(
  payments: readonly BillPayment[],
  amountOfDue: (first: BillPayment) => number,
): readonly BillPayment[] {
  const ordered = payments.filter(({ isInTrash }) => !isInTrash).sort(inOrder);
  const [first] = ordered;
  if (!first) return [];
  const amount = amountOfDue(first);
  return ordered.reduce<BillPayment[]>((counted, payment) => {
    const known = new Set(payment.values.known);
    const sawAll = counted.every(({ id }) => known.has(id));
    const sum = counted.reduce((total, { amount: paid }) => total + paid, payment.amount);
    return sawAll || sum <= amount ? [...counted, payment] : counted;
  }, []);
}
