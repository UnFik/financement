export type ItemValues = Readonly<Record<string, unknown>>;

const alwaysIgnored = ['updated_at', 'last_used_at'];

function inKeyOrder(value: unknown, ignored: readonly string[]): unknown {
  if (Array.isArray(value)) return value.map((entry) => inKeyOrder(entry, ignored));
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([name, entry]) => !ignored.includes(name) && entry !== null && entry !== undefined)
      .sort(([first], [second]) => (first < second ? -1 : 1))
      .map(([name, entry]) => [name, inKeyOrder(entry, ignored)]),
  );
}

export function comparisonKey(type: string, values: ItemValues | null): string {
  if (values === null) return 'removed';
  if (typeof values.deleted_at === 'number') return 'deleted';
  const ignored = type === 'category' ? [...alwaysIgnored, 'created_at'] : alwaysIgnored;
  return JSON.stringify(inKeyOrder(values, ignored));
}

export const isSameValue = (first: unknown, second: unknown) =>
  JSON.stringify(inKeyOrder(first, [])) === JSON.stringify(inKeyOrder(second, []));
