import type { NameProblem } from './inputError';

export const longestName = 50;

export function cleanName(name: string): string {
  return name.trim();
}

const toComparable = (name: string) => cleanName(name).toLowerCase();

export function isSameName(first: string, second: string): boolean {
  return toComparable(first) === toComparable(second);
}

export function nameContains(name: string, text: string): boolean {
  return name.toLowerCase().includes(toComparable(text));
}

export function nameProblem(
  name: string,
  otherNames: readonly string[] = [],
): NameProblem | undefined {
  const length = Array.from(cleanName(name)).length;
  if (length === 0) return 'empty';
  if (length > longestName) return 'too_long';
  return otherNames.some((other) => isSameName(name, other)) ? 'taken' : undefined;
}
