export type ItemValues = Readonly<Record<string, unknown>>;

const alwaysIgnored = ['updated_at', 'last_used_at'];

const ignoredByType: Readonly<Record<string, readonly string[]>> = {
  category: ['created_at'],
  limit: ['created_at', 'made_in'],
  move: ['created_at'],
  refund: ['created_at'],
  bill: ['created_at'],
  due: ['created_at'],
  payment: ['created_at'],
  routine: ['created_at'],
  routine_period: ['created_at'],
};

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

function selectedDayKey(values: ItemValues): string {
  const changes = values.changes as readonly { readonly start_day: number }[];
  return String(changes.at(-1)?.start_day ?? 1);
}

export function comparisonKey(type: string, values: ItemValues | null): string {
  if (values === null) return 'removed';
  if (type === 'warning') return type;
  if (typeof values.deleted_at === 'number') return 'deleted';
  if (type === 'start_day') return selectedDayKey(values);
  const ignored = [...alwaysIgnored, ...(ignoredByType[type] ?? [])];
  return JSON.stringify(inKeyOrder(values, ignored));
}

export const isSameValue = (first: unknown, second: unknown) =>
  JSON.stringify(inKeyOrder(first, [])) === JSON.stringify(inKeyOrder(second, []));

export function changeTimeOf(values: object): number | null {
  const { updated_at: updated, deleted_at: deleted } = values as Record<string, unknown>;
  const time = deleted ?? updated;
  return typeof time === 'number' ? time : null;
}
