import type { LocalDate } from '@/domain/localDate';
import type { BillKind, BillValues, DueValues, MonthKey, ReminderDays } from './billValues';
import { dateOfKey, termAt } from './schedule';

export interface Due {
  readonly key: MonthKey;
  readonly date: LocalDate;
  readonly kind: BillKind;
  readonly name: string;
  readonly isChanging: boolean;
  readonly termAmount: number | null;
  readonly ownAmount: number | null;
  readonly categoryId: string | null;
  readonly addsToLimit: boolean;
  readonly reminder: ReminderDays | null;
}

export function dueOf(bill: BillValues, key: MonthKey, changes: readonly DueValues[]): Due {
  const term = termAt(bill.terms, key);
  const own = changes.find(({ due_key: changed }) => changed === key);
  return {
    key,
    date: own?.date ?? dateOfKey(term, key),
    kind: term.kind,
    name: own?.name ?? term.name,
    isChanging: term.is_changing,
    termAmount: term.amount,
    ownAmount: own?.amount ?? null,
    categoryId: own?.category_id === undefined ? term.category_id : own.category_id,
    addsToLimit: own?.adds_to_limit ?? term.adds_to_limit,
    reminder: own?.reminder === undefined ? term.reminder : own.reminder,
  };
}
