import { cleanName, longestName } from '@/domain/records/names';

export interface NamedItem {
  readonly id: string;
  readonly name: string;
  readonly createdAt: number;
  readonly isBuiltIn: boolean;
}

const toComparable = (name: string) => cleanName(name).toLowerCase();
const numberEnding = / \(\d+\)$/;
const endSpace = /[\s\u200d]+$/u;

function compareItems(first: NamedItem, second: NamedItem) {
  if (first.isBuiltIn !== second.isBuiltIn) return first.isBuiltIn ? -1 : 1;
  if (first.createdAt !== second.createdAt) return first.createdAt - second.createdAt;
  return first.id < second.id ? -1 : 1;
}

function withNumber(name: string, number: number) {
  const ending = ` (${number})`;
  const base = Array.from(name.replace(numberEnding, ''));
  return (
    base
      .slice(0, longestName - ending.length)
      .join('')
      .replace(endSpace, '') + ending
  );
}

export function shownNamesOf(items: readonly NamedItem[]): ReadonlyMap<string, string> {
  const shown = new Map<string, string>();
  const used = new Set<string>();
  const others: NamedItem[] = [];
  for (const item of [...items].sort(compareItems)) {
    const comparable = toComparable(item.name);
    if (used.has(comparable)) {
      others.push(item);
      continue;
    }
    used.add(comparable);
    shown.set(item.id, item.name);
  }
  for (const { id, name } of others) {
    let number = 2;
    while (used.has(toComparable(withNumber(name, number)))) number += 1;
    const newName = withNumber(name, number);
    used.add(toComparable(newName));
    shown.set(id, newName);
  }
  return shown;
}
