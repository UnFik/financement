import type { BillTerm, BillValues, DueFields, DueValues, MonthKey } from './billValues';
import type { BillData } from './billDues';
import { startChange, type DueRef } from './billChanges';
import { dueStates, smallestPaymentCount } from './dueStates';
import { dateOfKey, termAt } from './schedule';
import { DomainError } from '@/domain/errors';

export interface BillEdit {
  readonly values: BillValues;
  readonly changes: readonly DueValues[];
}

export interface EditFromDue {
  readonly key: MonthKey;
  readonly term: Omit<BillTerm, 'from'>;
  readonly payments: number | null;
  readonly now: number;
}

export function changeThisDue(
  previous: DueValues | undefined,
  ref: DueRef,
  fields: DueFields,
  now: number,
): DueValues {
  return { ...startChange(previous, ref, now), ...fields };
}

export function changeFromDue(bill: BillData, { key, term, payments, now }: EditFromDue): BillEdit {
  const states = dueStates(bill, dateOfKey(termAt(bill.values.terms, key), key));
  const count = term.kind === 'monthly' ? payments : null;
  if (count !== null && count < smallestPaymentCount(states)) {
    throw new DomainError('input_invalid');
  }
  const values: BillValues = {
    ...bill.values,
    terms: [...bill.values.terms.filter(({ from }) => from < key), { ...term, from: key }],
    payments: count,
    updated_at: now,
  };
  const cleared = bill.changes
    .filter(({ due_key }) => due_key === key)
    .map(({ bill_id, due_key, is_skipped, created_at }) => ({
      bill_id,
      due_key,
      is_skipped,
      created_at,
      updated_at: now,
    }));
  const kept = states
    .filter((state) => state.key > key && state.isPaid)
    .map((state) =>
      changeThisDue(
        bill.changes.find(({ due_key }) => due_key === state.key),
        { bill_id: bill.id, due_key: state.key },
        { date: state.date, amount: state.amount!.amount },
        now,
      ),
    );
  return { values, changes: [...cleared, ...kept] };
}
