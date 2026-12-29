const SYMBOLS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const SYMBOL_BITS = 5;
const CODE_SYMBOLS = 28;
const CODE_BYTES = 18;
const GROUP_SYMBOLS = 4;
export const CODE_GROUPS = CODE_SYMBOLS / GROUP_SYMBOLS;

export type GroupPair = readonly [number, number];

const GROUP_PAIRS: GroupPair[] = Array.from({ length: CODE_GROUPS }, (_, a) =>
  Array.from({ length: CODE_GROUPS - a - 1 }, (_, b): GroupPair => [a, a + b + 1]),
).flat();

const clean = (text: string) => text.replace(/\s/g, '').toUpperCase();

export function encodeSymbols(bytes: Uint8Array) {
  if (bytes.length !== CODE_BYTES) throw new RangeError('The code has a wrong length');
  const bits = Array.from(bytes, (byte) => byte.toString(2).padStart(8, '0')).join('');
  const symbols = Array.from({ length: CODE_SYMBOLS }, (_, i) =>
    SYMBOLS.charAt(parseInt(bits.slice(i * SYMBOL_BITS, (i + 1) * SYMBOL_BITS), 2)),
  ).join('');
  return Array.from({ length: CODE_GROUPS }, (_, i) =>
    symbols.slice(i * GROUP_SYMBOLS, (i + 1) * GROUP_SYMBOLS),
  ).join(' ');
}

export function decodeSymbols(text: string): Uint8Array | null {
  const values = Array.from(clean(text), (symbol) => SYMBOLS.indexOf(symbol));
  if (values.length !== CODE_SYMBOLS || values.includes(-1)) return null;
  const bits = values
    .map((value) => value.toString(2).padStart(SYMBOL_BITS, '0'))
    .join('')
    .padEnd(CODE_BYTES * 8, '0');
  return Uint8Array.from({ length: CODE_BYTES }, (_, i) =>
    parseInt(bits.slice(i * 8, (i + 1) * 8), 2),
  );
}

export function chooseGroups(random: number): GroupPair {
  return GROUP_PAIRS[random % GROUP_PAIRS.length]!;
}

export function groupsMatch(code: string, groups: GroupPair, typed: readonly string[]) {
  const parts = code.split(' ');
  return (
    typed.length === groups.length && groups.every((group, i) => clean(typed[i]!) === parts[group])
  );
}
