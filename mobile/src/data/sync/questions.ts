import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { saveHistory } from '@/data/records/history';
import { readRoutineOfRecord, type RoutinePeriodOfRecord } from '@/data/routines/routineRows';
import type { SyncedEntity } from '@/data/types';
import type { Version } from '@/domain/sync/versions';
import { isSameValue, type ItemValues } from '@/domain/sync/values';
import { applyItem } from './applyItem';
import { hasEachNeed, readHistory, readNeeds } from './items';
import type { ItemRef } from './outbox';
import { readPhoneNames } from './phoneOfItem';
import { addVersion, prepareItem } from './prepare';
import { removeItem } from './removal';
import { followStageOneRules } from './settle';
import { refreshShownNames } from './shownNames';
import { SyncError } from './syncRequest';
import type { SyncContext } from './syncState';
import { allRemovals, readVersions, type KnownVersions } from './versionRows';

export interface QuestionItem {
  readonly type: SyncedEntity;
  readonly id: string;
}

export interface QuestionVersion {
  readonly id: string;
  readonly kind: 'kept' | 'deleted';
  readonly values: ItemValues | null;
  readonly phoneName: string | null;
  readonly isThisPhone: boolean;
}

export interface BillItem {
  readonly type: 'bill' | 'due' | 'routine' | 'routine_period';
  readonly id: string;
}

export interface Question<Item = QuestionItem> {
  readonly item: Item;
  readonly shownId: string;
  readonly versions: readonly QuestionVersion[];
  readonly hasDeletion: boolean;
  readonly differences: readonly string[];
  readonly routine?: RoutinePeriodOfRecord;
}

export interface BudgetItem {
  readonly type: 'limit' | 'start_day' | 'refund';
  readonly id: string;
}

type ChoosableItem = QuestionItem | BudgetItem | BillItem;

export interface Selection {
  readonly item: ChoosableItem;
  readonly versionId: string;
  readonly seen: readonly string[];
}

export type SelectionResult = 'saved' | 'changed' | 'not_ready';

const needingTypes: readonly string[] = ['record', 'bill', 'due', 'routine', 'routine_period'];
const ignoredFields = ['updated_at', 'last_used_at', 'created_at', 'made_in'];

function differencesOf(versions: readonly QuestionVersion[]): string[] {
  const values = versions.flatMap((version) =>
    version.kind === 'kept' && version.values ? [version.values] : [],
  );
  const [first] = values;
  if (!first) return [];
  const names = new Set(values.flatMap((version) => Object.keys(version)));
  return [...names]
    .filter((name) => !ignoredFields.includes(name))
    .filter((name) =>
      values.some((version) => !isSameValue(version[name] ?? null, first[name] ?? null)),
    )
    .sort();
}

export function distinct(open: readonly Version[]): Version[] {
  return open.filter(({ key }, index) => open.findIndex((other) => other.key === key) === index);
}

export async function prepareWaitingEdits(context: SyncContext) {
  const { database } = context;
  const edited = `SELECT o.type, o.item_id AS id FROM sync_outbox o
    WHERE o.is_too_large = 0 AND (
      SELECT count(*) FROM sync_versions v
      WHERE v.type = o.type AND v.item_id = o.item_id AND v.content IS NOT NULL
    ) > 1`;
  if (!(await database.first(edited))) return;
  await database.write(async (sql) => {
    for (const item of await sql.all<ItemRef>(edited)) {
      const { resolution } = await readVersions(sql, item);
      if (resolution.isQuestion) await prepareItem(sql, context, item);
    }
  });
}

const listedTypes: readonly QuestionItem['type'][] = ['wallet', 'category', 'record', 'favorite'];

export async function readQuestions<Item extends ChoosableItem>(
  sql: Sql,
  types: readonly Item['type'][],
) {
  const items = await sql.all<Item>(
    `SELECT type, item_id AS id FROM sync_versions
     WHERE content IS NOT NULL AND type IN (SELECT value FROM json_each(?))
     GROUP BY type, item_id HAVING count(*) > 1 ORDER BY min(place), item_id`,
    [JSON.stringify(types)],
  );
  const questions: { item: Item; known: KnownVersions }[] = [];
  for (const item of items) {
    const known = await readVersions(sql, item);
    if (known.resolution.isQuestion) questions.push({ item, known });
  }
  return questions;
}

export async function listQuestionItems({
  database,
}: Pick<DataContext, 'database'>): Promise<QuestionItem[]> {
  return (await readQuestions<QuestionItem>(database, listedTypes)).map(({ item }) => item);
}

export async function readVersionQuestions<Item extends QuestionItem | BillItem>(
  context: SyncContext,
  types: readonly Item['type'][],
) {
  const { database } = context;
  await prepareWaitingEdits(context);
  const phoneOf = await readPhoneNames(database);
  return (await readQuestions<Item>(database, types)).flatMap(({ item, known }) => {
    const { shown, open } = known.resolution;
    if (!shown) return [];
    const versions = distinct(open).map(({ id, kind, phone }): QuestionVersion => {
      return {
        id,
        kind: kind === 'kept' ? 'kept' : 'deleted',
        values: known.contents.get(id)?.values ?? null,
        ...phoneOf(phone),
      };
    });
    const question: Question<Item> = {
      item,
      shownId: versions.find(({ id }) => id === shown.id)?.id ?? versions[0]?.id ?? shown.id,
      versions,
      hasDeletion: versions.some(({ kind }) => kind === 'deleted'),
      differences: differencesOf(versions),
    };
    return [question];
  });
}

export async function listQuestions(context: SyncContext): Promise<Question[]> {
  const questions = await readVersionQuestions<QuestionItem>(context, listedTypes);
  const today = todayOf(context);
  const shown: Question[] = [];
  for (const question of questions) {
    const routine =
      question.item.type === 'record'
        ? await readRoutineOfRecord(context.database, today, question.item.id)
        : null;
    shown.push(routine ? { ...question, routine } : question);
  }
  return shown;
}

const withoutFee = ({ fee, ...values }: ItemValues) => values;
const feeOf = (values: ItemValues) => (values.fee ?? null) as ItemValues | null;

async function saveReplaced(
  sql: Sql,
  context: SyncContext,
  { type, id }: ChoosableItem,
  before: ItemValues,
  after: ItemValues,
) {
  await saveHistory(sql, context, {
    entity: type,
    id,
    before: withoutFee(before),
    after: withoutFee(after),
  });
  const fees = [feeOf(before), feeOf(after)];
  for (const feeId of new Set(fees.map((fee) => fee?.id))) {
    if (typeof feeId !== 'string') continue;
    const [oldFee, newFee] = fees.map((fee) => (fee?.id === feeId ? fee : null));
    if (isSameValue(oldFee, newFee)) continue;
    await saveHistory(sql, context, {
      entity: 'record',
      id: feeId,
      before: oldFee ?? null,
      after: newFee ?? null,
    });
  }
}

async function selectValues(
  sql: Sql,
  context: SyncContext,
  item: ChoosableItem,
  { versions, contents, resolution: { open } }: KnownVersions,
  chosen: Version,
): Promise<SelectionResult> {
  const found = contents.get(chosen.id)?.values;
  if (!found) return 'not_ready';
  if (needingTypes.includes(item.type) && !hasEachNeed(found, await readNeeds(sql))) {
    return 'not_ready';
  }
  const values = { ...found, updated_at: context.now() };
  for (const { id, key } of distinct(open)) {
    const other = contents.get(id)?.values;
    if (other && key !== chosen.key) await saveReplaced(sql, context, item, other, values);
  }
  const isComplete = open.some(({ kind }) => kind === 'removed');
  const history = await readHistory(sql, item, values, !isComplete);
  const parents = new Set(open.map(({ id }) => id));
  if (isComplete) allRemovals(versions).forEach((id) => parents.add(id));
  await addVersion(sql, context, item, { values, history }, [...parents]);
  if ((await readVersions(sql, item)).resolution.isQuestion) throw new SyncError('too_large');
  await applyItem(sql, context, item);
  return 'saved';
}

export async function selectVersion(
  sql: Sql,
  context: SyncContext,
  { item, versionId, seen }: Selection,
): Promise<SelectionResult> {
  await prepareItem(sql, context, item);
  const known = await readVersions(sql, item);
  const { open, isQuestion } = known.resolution;
  const present = distinct(open).map(({ id }) => id);
  const chosen = open.find(({ id }) => id === versionId);
  const isSeen = present.length === seen.length && present.every((id) => seen.includes(id));
  if (!isQuestion || !chosen || !isSeen) return 'changed';
  if (chosen.kind === 'removed') await removeItem(sql, context, item);
  else {
    const result = await selectValues(sql, context, item, known, chosen);
    if (result !== 'saved') return result;
  }
  await followStageOneRules(sql, context);
  await refreshShownNames(sql, context.builtInNames);
  return 'saved';
}

export const chooseVersion = (
  context: SyncContext,
  selection: Selection,
): Promise<SelectionResult> =>
  context.database.write((sql) => selectVersion(sql, context, selection));
