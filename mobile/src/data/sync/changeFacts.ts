import type { Sql } from '@/data/database/types';
import type { Version } from '@/domain/sync/versions';
import type { ItemValues } from '@/domain/sync/values';
import { money, type Money } from '@/domain/money';
import { readHistory, type HistoryPart } from './items';
import type { ItemRef } from './outbox';
import type { PhoneOf, PhoneOfChange } from './phoneOfItem';
import { readVersions, type KnownVersions } from './versionRows';

const amountBefore = (history: readonly HistoryPart[]): number | null => {
  const before = history.find(({ item }) => item === undefined)?.before;
  if (!before || typeof before.deleted_at === 'number') return null;
  return typeof before.amount === 'number' ? before.amount : null;
};

const parentsKey = ({ parents }: Version) => [...parents].sort().join();

export function commonAmountBefore({ resolution, contents }: KnownVersions): number | null {
  const [first, ...rest] = resolution.open;
  if (!first || first.parents.length === 0) return null;
  const historyOf = ({ id }: Version) => contents.get(id)?.history ?? [];
  const amount = amountBefore(historyOf(first));
  const isSame = rest.every(
    (other) => parentsKey(other) === parentsKey(first) && amountBefore(historyOf(other)) === amount,
  );
  return isSame ? amount : null;
}

export function isAddedOnEachPhone({ resolution: { open }, versions }: KnownVersions): boolean {
  const byId = new Map(versions.map((version) => [version.id, version]));
  const seen = new Set<string>();
  for (const version of open) {
    const family = new Set<string>();
    const waiting = [version.id];
    for (let id = waiting.pop(); id !== undefined; id = waiting.pop()) {
      const found = byId.get(id);
      if (!found || seen.has(id)) return false;
      if (family.has(id)) continue;
      family.add(id);
      waiting.push(...found.parents);
    }
    family.forEach((id) => seen.add(id));
  }
  return open.length > 1;
}

export interface ExpenseChange {
  readonly changedBy: PhoneOfChange | null;
  readonly previousAmount: Money | null;
}

async function isUnsent(sql: Sql, { type, id }: ItemRef) {
  return Boolean(
    await sql.first('SELECT 1 FROM sync_outbox WHERE type = ? AND item_id = ?', [type, id]),
  );
}

export async function readDeletingPhone(
  sql: Sql,
  phoneOf: PhoneOf,
  item: ItemRef,
): Promise<PhoneOfChange | null> {
  if (await isUnsent(sql, item)) return { phoneName: null, isThisPhone: true };
  const { shown } = (await readVersions(sql, item)).resolution;
  return shown?.kind === 'deleted' ? phoneOf(shown.phone) : null;
}

export async function readSmallerAmount(
  sql: Sql,
  phoneOf: PhoneOf,
  item: ItemRef,
  present: { amount: number; currency: Money['currency'] },
): Promise<ExpenseChange> {
  const known = await readVersions(sql, item);
  const { shown } = known.resolution;
  const isOwn = await isUnsent(sql, item);
  const before = isOwn
    ? amountBefore(await readHistory(sql, item, present as ItemValues, true))
    : commonAmountBefore(known);
  const changedBy = isOwn ? { phoneName: null, isThisPhone: true } : shown && phoneOf(shown.phone);
  if (before === null || before <= present.amount || !changedBy) {
    return { changedBy: null, previousAmount: null };
  }
  return { changedBy, previousAmount: money(before, present.currency) };
}
