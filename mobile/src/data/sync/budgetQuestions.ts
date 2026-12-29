import { readBudgetState, type BudgetState } from '@/data/budgets/budgetState';
import { writeMove } from '@/data/budgets/moves';
import { withBudgetWarnings } from '@/data/budgets/warnings';
import type { Sql } from '@/data/database/types';
import type { NewWarning } from '@/data/types';
import type { LimitValues, MoveValues } from '@/domain/budgets/budgetValues';
import { moveConflicts, selectedMove, type MoveConflict } from '@/domain/budgets/moveChoice';
import { startOfLimit } from '@/domain/budgets/periodLimits';
import type { LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import type { ItemRef } from './outbox';
import {
  distinct,
  prepareWaitingEdits,
  readPhoneNames,
  readQuestions,
  selectVersion,
  type LimitItem,
  type SelectionResult,
} from './questions';
import type { SyncContext } from './syncState';
import { readVersions, type KnownVersions } from './versionRows';

export interface PhoneOfChange {
  readonly phoneName: string | null;
  readonly isThisPhone: boolean;
}

export interface LimitSummary {
  readonly limitId: string;
  readonly categoryId: string;
  readonly periodStart: LocalDate;
}

export interface LimitAmount extends LimitSummary, PhoneOfChange {
  readonly amount: Money;
  readonly isDeleted: boolean;
}

export interface MoveSummary {
  readonly moveId: string;
  readonly sourceCategoryId: string;
  readonly targetCategoryId: string;
  readonly amount: Money;
}

export type VersionOption = LimitAmount & { readonly id: string };
export type MoveOption = MoveSummary & PhoneOfChange & { readonly id: string };

export interface KeptLimitsOption {
  readonly id: string;
  readonly limits: readonly LimitAmount[];
}

export type BudgetQuestion =
  | (LimitSummary & {
      readonly kind: 'limit';
      readonly id: string;
      readonly shownId: string;
      readonly options: readonly VersionOption[];
    })
  | {
      readonly kind: 'move';
      readonly id: string;
      readonly options: readonly (MoveOption | KeptLimitsOption)[];
    };

export interface BudgetAnswer {
  readonly id: string;
  readonly optionId: string;
  readonly seen: readonly string[];
}

export interface BudgetAnswerResult {
  readonly result: SelectionResult;
  readonly warnings: readonly NewWarning[];
}

type PhoneOf = (phone: string) => PhoneOfChange;

const conflictsOf = (state: BudgetState) =>
  moveConflicts(state, state.allMoves, new Set(state.limits.map(({ id }) => id)));

const limitQuestions = (sql: Sql) => readQuestions<LimitItem>(sql, ['limit']);

async function findConflicts(sql: Sql) {
  if (!(await sql.first('SELECT id FROM limit_moves LIMIT 1'))) return null;
  const state = await readBudgetState(sql);
  return { state, conflicts: conflictsOf(state) };
}

export async function listBudgetQuestionItems(sql: Sql): Promise<ItemRef[]> {
  const limits = (await limitQuestions(sql)).map(({ item }) => item);
  const conflicts = (await findConflicts(sql))?.conflicts ?? [];
  return [...limits, ...conflicts.map(({ moveId }) => ({ type: 'move' as const, id: moveId }))];
}

function summaryOf(state: BudgetState, limitId: string, values: LimitValues): LimitSummary {
  return {
    limitId,
    categoryId: values.category_id,
    periodStart: startOfLimit(values, state.plan),
  };
}

function toLimitQuestion(
  state: BudgetState,
  phoneOf: PhoneOf,
  { item, known }: { item: LimitItem; known: KnownVersions },
): BudgetQuestion[] {
  const { shown, open } = known.resolution;
  const present = shown && (known.contents.get(shown.id)?.values as LimitValues | null);
  if (!shown || !present) return [];
  const options = distinct(open).flatMap(({ id, phone, key }): VersionOption[] => {
    const values = known.contents.get(id)?.values as LimitValues | null | undefined;
    if (!values) return [];
    return [
      {
        id,
        ...summaryOf(state, item.id, values),
        ...phoneOf(phone),
        amount: money(values.amount),
        isDeleted: key === 'deleted',
      },
    ];
  });
  const shownKey = shown.key;
  const shownId = distinct(open).find(({ key }) => key === shownKey)?.id ?? shown.id;
  return [{ kind: 'limit', id: item.id, shownId, options, ...summaryOf(state, item.id, present) }];
}

async function readPhoneOfItem(sql: Sql, phoneOf: PhoneOf, item: ItemRef) {
  const isUnsent = await sql.first('SELECT 1 FROM sync_outbox WHERE type = ? AND item_id = ?', [
    item.type,
    item.id,
  ]);
  const shown = isUnsent ? null : (await readVersions(sql, item)).resolution.shown;
  return shown ? phoneOf(shown.phone) : { phoneName: null, isThisPhone: true };
}

async function toMoveQuestion(
  sql: Sql,
  state: BudgetState,
  phoneOf: PhoneOf,
  { moveId, rivalIds, limits }: MoveConflict,
): Promise<BudgetQuestion> {
  const moveOption = async (id: string): Promise<MoveOption> => {
    const { values } = state.allMoves.find((move) => move.id === id)!;
    const categoryOf = (limitId: string) =>
      state.limits.find((limit) => limit.id === limitId)!.values.category_id;
    return {
      id: `move:${id}`,
      moveId: id,
      sourceCategoryId: categoryOf(values.source_id),
      targetCategoryId: categoryOf(values.target_id),
      amount: money(values.amount),
      ...(await readPhoneOfItem(sql, phoneOf, { type: 'move', id })),
    };
  };
  const options: (MoveOption | KeptLimitsOption)[] = [];
  for (const id of [moveId, ...rivalIds]) options.push(await moveOption(id));
  const kept: LimitAmount[] = [];
  for (const { limitId, amount, isDeleted } of limits) {
    const { values } = state.limits.find((limit) => limit.id === limitId)!;
    kept.push({
      ...summaryOf(state, limitId, values),
      ...(await readPhoneOfItem(sql, phoneOf, { type: 'limit', id: limitId })),
      amount: money(amount),
      isDeleted,
    });
  }
  if (kept.length > 0) {
    const parts = kept.map((it) => `${it.limitId}:${it.amount.amount}:${it.isDeleted}`);
    options.push({ id: `limits:${parts.join(',')}`, limits: kept });
  }
  return { kind: 'move', id: moveId, options };
}

async function readBudgetQuestions(sql: Sql): Promise<BudgetQuestion[]> {
  const limits = await limitQuestions(sql);
  const found = await findConflicts(sql);
  if (limits.length === 0 && !found?.conflicts.length) return [];
  const state = found?.state ?? (await readBudgetState(sql));
  const phoneOf = await readPhoneNames(sql);
  const questions = limits.flatMap((question) => toLimitQuestion(state, phoneOf, question));
  for (const conflict of found?.conflicts ?? []) {
    questions.push(await toMoveQuestion(sql, state, phoneOf, conflict));
  }
  return questions;
}

export async function listBudgetQuestions(context: SyncContext): Promise<BudgetQuestion[]> {
  await prepareWaitingEdits(context);
  return context.database.write(readBudgetQuestions);
}

async function answerMove(
  sql: Sql,
  context: SyncContext,
  { id, optionId }: BudgetAnswer,
): Promise<void> {
  const state = await readBudgetState(sql);
  const conflict = conflictsOf(state).find(({ moveId }) => moveId === id)!;
  const chosen = optionId.startsWith('move:') ? optionId.slice('move:'.length) : null;
  const moveId = chosen ?? id;
  const present = state.allMoves.find((move) => move.id === moveId)!.values;
  const rivalIds = chosen === id ? conflict.rivalIds : [id];
  const selected: MoveValues | null =
    chosen === null
      ? { ...present, deleted_at: context.now() }
      : selectedMove({
          limits: state.limits,
          moves: state.allMoves,
          hidden: new Set(),
          moveId,
          rivalIds,
        });
  if (!selected) return;
  await writeMove(sql, context, state, moveId, { ...selected, updated_at: context.now() });
}

export function chooseBudgetAnswer(
  context: SyncContext,
  answer: BudgetAnswer,
): Promise<BudgetAnswerResult> {
  const { id, optionId, seen } = answer;
  return context.database.write(async (sql) => {
    const question = (await readBudgetQuestions(sql)).find((it) => it.id === id);
    const present = question?.options.map((option) => option.id) ?? [];
    const isSeen =
      present.includes(optionId) &&
      present.length === seen.length &&
      present.every((it) => seen.includes(it));
    if (!question || !isSeen) return { result: 'changed', warnings: [] };
    const { result, warnings } = await withBudgetWarnings(
      sql,
      context,
      question.kind === 'limit' ? 'limit_changed' : 'limit_moved',
      async (): Promise<SelectionResult> => {
        if (question.kind === 'move') {
          await answerMove(sql, context, answer);
          return 'saved';
        }
        const item = { type: 'limit' as const, id };
        return selectVersion(sql, context, { item, versionId: optionId, seen });
      },
    );
    return { result, warnings };
  });
}
