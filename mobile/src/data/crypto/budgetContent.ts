import { billFields, billOptionalFields } from './billContent';
import type { Content, ItemType } from './content';
import {
  type Check,
  hasShape,
  isFlag,
  isList,
  isNumber,
  isObject,
  isText,
  orNull,
} from './fieldChecks';

const times = { created_at: isNumber, updated_at: isNumber, deleted_at: orNull(isNumber) };

const fields: Partial<Record<ItemType, Readonly<Record<string, Check>>>> = {
  limit: {
    category_id: isText,
    period_start: isText,
    tag: isText,
    made_in: isText,
    amount: isNumber,
    moves: isList,
    without: isList,
    ...times,
  },
  move: {
    source_id: isText,
    target_id: isText,
    amount: isNumber,
    bases: isObject,
    over: isList,
    instead_of: isList,
    turn: isNumber,
    is_based_again: isFlag,
    ...times,
  },
  start_day: { changes: isList, steps: isList, updated_at: isNumber },
  refund: {
    expense_id: isText,
    category_id: orNull(isText),
    amount: isNumber,
    local_date: isText,
    time_zone: isText,
    ...times,
    deleted_date: orNull(isText),
  },
  warning: {
    limit_id: isText,
    threshold: isNumber,
    status: isText,
    reason: orNull(isText),
    created_at: isNumber,
  },
  ...billFields,
};

const optionalFields: Partial<Record<ItemType, Readonly<Record<string, Check>>>> =
  billOptionalFields;

const removable: readonly ItemType[] = ['refund', 'payment'];

export function hasFields({ type, values }: Content): boolean {
  const expected = fields[type];
  if (!expected) return true;
  if (values === null) return removable.includes(type);
  return hasShape(values, expected, optionalFields[type]);
}
