export type Check = (value: unknown) => boolean;

export const isText: Check = (value) => typeof value === 'string';
export const isNumber: Check = (value) => Number.isSafeInteger(value);
export const isFlag: Check = (value) => typeof value === 'boolean';
export const isList: Check = (value) => Array.isArray(value);
export const isObject: Check = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
export const orNull =
  (check: Check): Check =>
  (value) =>
    value === null || check(value);

export function hasShape(
  value: unknown,
  required: Readonly<Record<string, Check>>,
  optional: Readonly<Record<string, Check>> = {},
): boolean {
  if (!isObject(value)) return false;
  const found = value as Readonly<Record<string, unknown>>;
  return (
    Object.keys(required).every((name) => Object.hasOwn(found, name)) &&
    Object.entries(found).every(([name, entry]) => {
      const check = Object.hasOwn(required, name) ? required[name] : optional[name];
      return Object.hasOwn({ ...required, ...optional }, name) && check!(entry);
    })
  );
}
