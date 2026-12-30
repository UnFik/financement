import { addDays, type LocalDate } from '@/domain/localDate';
import { periodAfter, periodAt, type StartDayHistory } from '@/domain/period';
import type { BillValues, DueValues, MonthKey, PaymentValues } from './billValues';
import { dueOf, type Due } from './due';
import { addMonths, dateOfKey } from './schedule';

const KEY_STEP = { monthly: 1, yearly: 12 } as const;
const MOVED_DATE_MARGIN_DAYS = 366;

export interface BillPayment {
  readonly id: string;
  readonly values: PaymentValues;
  readonly amount: number;
  readonly paidOn: LocalDate;
  readonly isInTrash: boolean;
  readonly firstPlace: number | null;
}

export interface BillData {
  readonly id: string;
  readonly values: BillValues;
  readonly changes: readonly DueValues[];
  readonly payments: readonly BillPayment[];
}

export interface BillDue extends Due {
  readonly billId: string;
  readonly number: number | null;
  readonly payments: readonly BillPayment[];
  readonly isSkipped: boolean;
  readonly canTakeSkipBack: boolean;
}

function scheduledKeys({ terms }: BillValues, until: LocalDate): readonly MonthKey[] {
  const horizon = addDays(until, MOVED_DATE_MARGIN_DAYS);
  return terms.flatMap((term, index) => {
    const end = terms[index + 1]?.from;
    const keys: MonthKey[] = [];
    let key = term.from;
    while ((end === undefined || key < end) && dateOfKey(term, key) <= horizon) {
      keys.push(key);
      if (term.kind === 'once') break;
      key = addMonths(key, KEY_STEP[term.kind]);
    }
    return keys;
  });
}

export function billDues(
  { id, values, changes, payments }: BillData,
  until: LocalDate,
): readonly BillDue[] {
  const scheduled = scheduledKeys(values, until);
  const kept = payments.filter(({ isInTrash }) => !isInTrash);
  const skipped = changes.filter(({ is_skipped }) => is_skipped);
  const keys = new Set([
    ...scheduled,
    ...kept.map(({ values: payment }) => payment.due_key),
    ...skipped.map(({ due_key }) => due_key),
  ]);
  const dues = [...keys].flatMap((key) => {
    const due = dueOf(values, key, changes);
    const number = scheduled.indexOf(key) + 1 || null;
    const isScheduled =
      number !== null &&
      (values.stopped_from === null || due.date < values.stopped_from) &&
      (values.payments === null || number <= values.payments);
    const paid = kept.filter(({ values: payment }) => payment.due_key === key);
    const hasSkip = skipped.some(({ due_key }) => due_key === key);
    const isKept = paid.length > 0 || hasSkip;
    if (!isKept && !(isScheduled && due.date <= until)) return [];
    const isSkipped = hasSkip && paid.length === 0;
    return [
      {
        ...due,
        billId: id,
        number,
        payments: paid,
        isSkipped,
        canTakeSkipBack: isSkipped && isScheduled,
      },
    ];
  });
  return dues.sort((first, second) => first.date.localeCompare(second.date));
}

export function stoppedFrom(today: LocalDate, history: StartDayHistory): LocalDate {
  return periodAfter(periodAt(today, history), history).start;
}
