import type { Sql } from '@/data/database/types';
import { comparisonKey, type ItemValues } from '@/domain/sync/values';
import { readHistory, readItems } from './items';
import { readLocalItems, savePhoneName } from './localItems';
import { inGroups, keyOf, queueItem, type ItemRef } from './outbox';
import { addVersion } from './prepare';
import { raiseNextNumber } from './sendChanges';
import { followStageOneRules, retryInbox } from './settle';
import { refreshShownNames } from './shownNames';
import { SyncError } from './syncRequest';
import { readState, updateState, type SyncContext } from './syncState';
import { keepBudgets } from './syncWarnings';
import { takeTurn } from './turns';
import { readAllVersions } from './versionRows';

export interface JoinQuestion {
  readonly onPhone: number;
  readonly inAccount: number;
}

const countOnPhone = 'SELECT count(*) FROM present_records WHERE transfer_id IS NULL';

const countInAccount = `
  SELECT count(DISTINCT item_id) FROM sync_versions
  WHERE type = 'record' AND kind = 'kept'
    AND change_id NOT IN (SELECT change_id FROM sync_closed WHERE kind = 'removal')
    AND change_id NOT IN (SELECT value FROM sync_versions child, json_each(child.parents))`;

export async function getJoinQuestion({ database }: SyncContext): Promise<JoinQuestion | null> {
  const state = await readState(database);
  if (!state || state.is_joined === 1 || state.synced_at === null) return null;
  return database.first<{ onPhone: number; inAccount: number }>(
    `SELECT (${countOnPhone}) AS "onPhone", (${countInAccount}) AS "inAccount"`,
  );
}

interface OwnItem {
  readonly item: ItemRef;
  readonly values: ItemValues;
  readonly isKnown: boolean;
  readonly isEqual: boolean;
}

async function compareItems(sql: Sql): Promise<OwnItem[]> {
  const compared: OwnItem[] = [];
  const all = await readLocalItems(sql);
  for (const items of inGroups(all)) {
    const present = await readItems(sql, items);
    const known = await readAllVersions(sql, items);
    for (const item of items) {
      const values = present.get(keyOf(item));
      const found = known.get(keyOf(item));
      if (!values || !found) continue;
      const key = comparisonKey(item.type, values);
      const isEqual = found.resolution.open.some((version) => version.key === key);
      compared.push({ item, values, isKnown: found.versions.length > 0, isEqual });
    }
  }
  return compared;
}

async function joinItems(sql: Sql, context: SyncContext, items: readonly OwnItem[]) {
  await updateState(sql, { is_joined: 1, state: 'active' });
  await raiseNextNumber(sql);
  for (const { item, values, isKnown, isEqual } of items) {
    if (isEqual) continue;
    if (!isKnown) {
      await queueItem(sql, context, item, true);
      continue;
    }
    const history = await readHistory(sql, item, values, false);
    await addVersion(sql, context, item, { values, history }, []);
  }
  await savePhoneName(sql, context);
  await keepBudgets(sql, context);
  await retryInbox(sql, context);
  await followStageOneRules(sql, context);
  await refreshShownNames(sql, context.builtInNames);
}

export async function settleJoin(context: SyncContext): Promise<void> {
  if ((await readState(context.database))?.is_joined !== 0) return;
  await context.database.write(async (sql) => {
    const items = await compareItems(sql);
    if (items.every(({ isEqual }) => isEqual)) await joinItems(sql, context, items);
  });
}

export function mergeRecords(context: SyncContext): Promise<void> {
  return takeTurn(context, () =>
    context.database.write(async (sql) => {
      const state = await readState(sql);
      if (!state || state.synced_at === null) throw new SyncError('sync_not_started');
      if (state.is_joined === 0) await joinItems(sql, context, await compareItems(sql));
    }),
  );
}

export async function startWithOwnRecords(sql: Sql, context: SyncContext): Promise<void> {
  await joinItems(sql, context, await compareItems(sql));
}
