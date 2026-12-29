import { ZERO_HASH } from './bytes';
import type { ListEntry } from './phoneList';

export type ChainEnd = { number: number; hash: string };
export type ChainEnds = ReadonlyMap<string, ChainEnd>;

export const NO_CHANGE: ChainEnd = { number: 0, hash: ZERO_HASH };

export function checkpointsOf(list: readonly ListEntry[], phone: string): ChainEnd[] {
  return list.flatMap((entry) => entry.checkpoints.filter((point) => point.phone === phone));
}

export function lastCheckpoint(list: readonly ListEntry[], phone: string) {
  return checkpointsOf(list, phone).at(-1) ?? NO_CHANGE;
}

export function closingCheckpoint(list: readonly ListEntry[], from: ListEntry, phone: string) {
  const closing = list.find(
    (entry) => entry.number > from.number && (entry.key !== from.key || !hasPhone(entry, phone)),
  );
  return closing?.checkpoints.find((point) => point.phone === phone) ?? null;
}

export function hasPhone(entry: ListEntry, phone: string) {
  return entry.phones.some(({ id }) => id === phone);
}
