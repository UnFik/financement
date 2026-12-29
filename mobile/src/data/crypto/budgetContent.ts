import type { Content, ItemType } from './content';

type Check = (value: unknown) => boolean;

const isText: Check = (value) => typeof value === 'string';
const isNumber: Check = (value) => Number.isSafeInteger(value);
const isFlag: Check = (value) => typeof value === 'boolean';
const isList: Check = (value) => Array.isArray(value);
const isObject: Check = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const orNull =
  (check: Check): Check =>
  (value) =>
    value === null || check(value);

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
};

export function hasFields({ type, values }: Content): boolean {
  const expected = fields[type];
  if (!expected) return true;
  if (values === null) return type === 'refund';
  if (!isObject(values)) return false;
  const found = values as Readonly<Record<string, unknown>>;
  const names = Object.keys(expected);
  return (
    Object.keys(found).length === names.length &&
    names.every((name) => Object.hasOwn(found, name) && expected[name]!(found[name]))
  );
}
