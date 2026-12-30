import { addDays, type LocalDate } from '@/domain/localDate';
import { periodAt, type StartDayHistory } from '@/domain/period';
import type { BillData } from './billDues';
import { dueStates, type DueState } from './dueStates';
import { dateOfKey, termAt } from './schedule';

const DAYS_TO_THE_NEXT_KEY = 732;

const isOpen = ({ isPaid, isSkipped }: DueState) => !isPaid && !isSkipped;

function searchEnd({ values, changes, payments }: BillData, periodEnd: LocalDate): LocalDate {
  const keys = [
    ...values.terms.map(({ from }) => from),
    ...changes.map(({ due_key }) => due_key),
    ...payments.map(({ values: payment }) => payment.due_key),
  ];
  const last = keys
    .map((key) => dateOfKey(termAt(values.terms, key), key))
    .reduce((latest, date) => (date > latest ? date : latest), periodEnd);
  return addDays(last, DAYS_TO_THE_NEXT_KEY);
}

export function upcomingDues(
  bill: BillData,
  today: LocalDate,
  history: StartDayHistory,
): readonly DueState[] {
  const { end } = periodAt(today, history);
  return dueStates(bill, searchEnd(bill, end))
    .filter(isOpen)
    .filter(({ date }, index) => date >= today && (index === 0 || date <= end));
}

export function lateDues(states: readonly DueState[], today: LocalDate): readonly DueState[] {
  return states
    .filter((state) => isOpen(state) && state.date < today)
    .sort((first, second) => first.date.localeCompare(second.date));
}
