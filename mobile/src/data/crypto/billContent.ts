import { type Check, hasShape, isFlag, isList, isNumber, isText, orNull } from './fieldChecks';

const schedule = { from: isText, first: isText, day: isNumber };

const billTerm = {
  ...schedule,
  kind: isText,
  name: isText,
  is_changing: isFlag,
  amount: orNull(isNumber),
  category_id: orNull(isText),
  adds_to_limit: isFlag,
  reminder: orNull(isNumber),
};

const routineTerm = {
  ...schedule,
  name: isText,
  amount: isNumber,
  category_id: orNull(isText),
  wallet_id: isText,
  to_wallet_id: orNull(isText),
};

const termsOf =
  (term: Readonly<Record<string, Check>>): Check =>
  (value) =>
    isList(value) &&
    (value as unknown[]).length > 0 &&
    (value as unknown[]).every((entry) => hasShape(entry, term));

const times = { created_at: isNumber, updated_at: isNumber };

export const billFields = {
  bill: {
    terms: termsOf(billTerm),
    payments: orNull(isNumber),
    made_category: isFlag,
    stopped_from: orNull(isText),
    ...times,
  },
  due: { bill_id: isText, due_key: isText, is_skipped: isFlag, ...times },
  payment: {
    bill_id: isText,
    due_key: isText,
    record_id: isText,
    total: orNull(isNumber),
    known: isList,
    created_at: isNumber,
  },
  routine: {
    type: isText,
    terms: termsOf(routineTerm),
    time_zone: isText,
    stopped_on: orNull(isText),
    ...times,
  },
  routine_period: { routine_id: isText, period_key: isText, is_skipped: isFlag, ...times },
} as const;

export const billOptionalFields = {
  due: {
    name: isText,
    date: isText,
    amount: isNumber,
    category_id: orNull(isText),
    adds_to_limit: isFlag,
    reminder: orNull(isNumber),
  },
} as const;
