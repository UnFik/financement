import { knownMoves, readBudgetState, type BudgetState } from '@/data/budgets/budgetState';
import { startDayId } from '@/data/budgets/ids';
import { writeMove } from '@/data/budgets/moves';
import { saveLimitRow } from '@/data/budgets/rows';
import { deleteKeptRefunds, keepRefundedExpense } from '@/data/records/trash';
import { withBudgetWarnings } from '@/data/budgets/warnings';
import type { Sql } from '@/data/database/types';
import type { NewWarning } from '@/data/types';
import type { WarningCause } from '@/domain/budgets/budgetWarning';
import type { LimitValues, MoveValues, PlacedLimit } from '@/domain/budgets/budgetValues';
import {
  moveConflicts,
  replacedBy,
  selectedMove,
  type MoveConflict,
} from '@/domain/budgets/moveChoice';
import { isReceivedAfter } from '@/domain/budgets/moveState';
import { startOfLimit } from '@/domain/budgets/periodLimits';
import type { LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import { changeTimeOf } from '@/domain/sync/values';
import { commonAmountBefore, isAddedOnEachPhone } from './changeFacts';
import type { ItemRef } from './outbox';
import {
  distinct,
  prepareWaitingEdits,
  readQuestions,
  selectVersion,
  type BudgetItem,
  type SelectionResult,
} from './questions';
import { readPhoneNames, readPhoneOfItem, type PhoneOf, type PhoneOfChange } from './phoneOfItem';
import type { SyncContext } from './syncState';
import {
  listRefundQuestionItems,
  readRefundQuestions,
  type RefundQuestion,
} from './refundQuestions';
import type { KnownVersions } from './versionRows';

export interface LimitSummary {
  readonly limitId: string;
  readonly categoryId: string;
  readonly periodStart: LocalDate;
}

export interface LimitAmount extends LimitSummary, PhoneOfChange {
  readonly amount: Money;
  readonly isDeleted: boolean;
  readonly time: number | null;
}

export interface MoveSummary {
  readonly moveId: string;
  readonly sourceCategoryId: string;
  readonly targetCategoryId: string;
  readonly amount: Money;
}

export type VersionOption = LimitAmount & { readonly id: string };
export type MoveOption = MoveSummary &
  PhoneOfChange & {
    readonly id: string;
    readonly time: number | null;
    readonly replacedIds: readonly string[];
  };

export type StartDayOption = PhoneOfChange & {
  readonly id: string;
  readonly startDay: number;
  readonly time: number | null;
};

export interface KeptLimitsOption {
  readonly id: string;
  readonly limits: readonly LimitAmount[];
}

export type BudgetQuestion =
  | RefundQuestion
  | (LimitSummary & {
      readonly kind: 'limit';
      readonly id: string;
      readonly isAdded: boolean;
      readonly previousAmount: Money | null;
      readonly shownId: string;
      readonly options: readonly VersionOption[];
    })
  | {
      readonly kind: 'start_day';
      readonly id: string;
      readonly shownId: string;
      readonly options: readonly StartDayOption[];
    }
  | {
      readonly kind: 'duplicate';
      readonly id: string;
      readonly categoryId: string;
      readonly periodStart: LocalDate;
      readonly shownId: string;
      readonly options: readonly VersionOption[];
    }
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

const conflictsOf = (state: BudgetState) =>
  moveConflicts(state, state.allMoves, new Set(state.limits.map(({ id }) => id)), state.hidden);

const versionQuestions = (sql: Sql) => readQuestions<BudgetItem>(sql, ['start_day', 'limit']);

interface Duplicate {
  readonly id: string;
  readonly categoryId: string;
  readonly periodStart: LocalDate;
  readonly limits: readonly PlacedLimit[];
}

function duplicatesOf(state: BudgetState): Duplicate[] {
  return state.periods().flatMap((period) => {
    const { own, duplicates } = state.inPeriod(period);
    return duplicates.map((categoryId) => ({
      id: `duplicate:${period.start}:${categoryId}`,
      categoryId,
      periodStart: period.start,
      limits: own.filter(
        ({ values }) => values.category_id === categoryId && values.deleted_at === null,
      ),
    }));
  });
}

async function findOfState(sql: Sql) {
  const hasCause = await sql.first(
    'SELECT id FROM limit_moves UNION ALL SELECT id FROM start_day LIMIT 1',
  );
  if (!hasCause) return null;
  const state = await readBudgetState(sql);
  const asked = new Set((await versionQuestions(sql)).map(({ item }) => item.id));
  const duplicates = duplicatesOf(state).filter(
    ({ limits }) => !limits.some(({ id }) => asked.has(id)),
  );
  return { state, conflicts: conflictsOf(state), duplicates };
}

export async function listBudgetQuestionItems(sql: Sql): Promise<ItemRef[]> {
  const versions = (await versionQuestions(sql)).map(({ item }) => item);
  const found = await findOfState(sql);
  return [
    ...versions,
    ...(found?.duplicates ?? []).map(({ limits }) => ({
      type: 'limit' as const,
      id: limits[0]!.id,
    })),
    ...(found?.conflicts ?? []).map(({ moveId }) => ({ type: 'move' as const, id: moveId })),
    ...(await listRefundQuestionItems(sql)),
  ];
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
  { item, known }: { item: BudgetItem; known: KnownVersions },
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
        time: changeTimeOf(values),
      },
    ];
  });
  const shownKey = shown.key;
  const shownId = distinct(open).find(({ key }) => key === shownKey)?.id ?? shown.id;
  const before = commonAmountBefore(known);
  return [
    {
      kind: 'limit',
      id: item.id,
      isAdded: isAddedOnEachPhone(known),
      previousAmount: before === null ? null : money(before),
      shownId,
      options,
      ...summaryOf(state, item.id, present),
    },
  ];
}

function toStartDayQuestion(
  phoneOf: PhoneOf,
  { known }: { known: KnownVersions },
): BudgetQuestion[] {
  const { shown, open } = known.resolution;
  if (!shown) return [];
  const options = distinct(open).map(({ id, phone, key }) => {
    const values = known.contents.get(id)?.values;
    return {
      id,
      startDay: Number(key),
      time: values ? changeTimeOf(values) : null,
      ...phoneOf(phone),
    };
  });
  const shownId = options.find(({ startDay }) => startDay === Number(shown.key))?.id ?? shown.id;
  return [{ kind: 'start_day', id: startDayId(), shownId, options }];
}

async function toMoveQuestion(
  sql: Sql,
  state: BudgetState,
  phoneOf: PhoneOf,
  conflict: MoveConflict,
): Promise<BudgetQuestion> {
  const { moveId, rivalIds, limits } = conflict;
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
      time: changeTimeOf(values),
      replacedIds: replacedBy(conflict, id),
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
      time: changeTimeOf(values),
    });
  }
  if (kept.length > 0) {
    const parts = kept.map((it) => `${it.limitId}:${it.amount.amount}:${it.isDeleted}`);
    options.push({ id: `limits:${parts.join(',')}`, limits: kept });
  }
  return { kind: 'move', id: moveId, options };
}

async function toDuplicateQuestion(
  sql: Sql,
  phoneOf: PhoneOf,
  { id, categoryId, periodStart, limits }: Duplicate,
): Promise<BudgetQuestion> {
  const options: VersionOption[] = [];
  for (const limit of limits) {
    const { amount } = limit.values;
    options.push({
      id: `${limit.id}:${amount}`,
      limitId: limit.id,
      categoryId,
      periodStart,
      ...(await readPhoneOfItem(sql, phoneOf, { type: 'limit', id: limit.id })),
      amount: money(amount),
      isDeleted: false,
      time: changeTimeOf(limit.values),
    });
  }
  return { kind: 'duplicate', id, categoryId, periodStart, shownId: options[0]!.id, options };
}

async function readBudgetQuestions(sql: Sql): Promise<BudgetQuestion[]> {
  const versions = await versionQuestions(sql);
  const found = await findOfState(sql);
  const phoneOf = await readPhoneNames(sql);
  const refunds = await readRefundQuestions(sql, phoneOf);
  if (versions.length === 0 && !found?.conflicts.length && !found?.duplicates.length) {
    return refunds;
  }
  const state = found?.state ?? (await readBudgetState(sql));
  const questions = versions.flatMap((question) =>
    question.item.type === 'start_day'
      ? toStartDayQuestion(phoneOf, question)
      : toLimitQuestion(state, phoneOf, question),
  );
  for (const duplicate of found?.duplicates ?? []) {
    questions.push(await toDuplicateQuestion(sql, phoneOf, duplicate));
  }
  for (const conflict of found?.conflicts ?? []) {
    questions.push(await toMoveQuestion(sql, state, phoneOf, conflict));
  }
  return [...questions, ...refunds];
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
  const rivalIds = replacedBy(conflict, moveId);
  const selected: MoveValues | null =
    chosen === null
      ? { ...present, deleted_at: context.now() }
      : selectedMove({
          limits: state.limits,
          moves: state.allMoves,
          hidden: state.hidden,
          moveId,
          rivalIds,
        });
  if (!selected) return;
  await writeMove(sql, context, state, moveId, { ...selected, updated_at: context.now() });
}

async function writeKeptLimit(
  sql: Sql,
  context: SyncContext,
  state: BudgetState,
  limit: PlacedLimit,
) {
  const earlier = state.allMoves.filter(
    (move) => knownMoves(state, limit.id).includes(move.id) && !isReceivedAfter(limit, move),
  );
  const without = new Set([...limit.values.without, ...earlier.map(({ id }) => id)]);
  await saveLimitRow(sql, context, limit.id, limit.values, {
    ...limit.values,
    without: [...without],
    updated_at: context.now(),
  });
}

async function keepOneLimit(
  sql: Sql,
  context: SyncContext,
  { id, optionId }: BudgetAnswer,
): Promise<void> {
  const state = await readBudgetState(sql);
  const { limits } = duplicatesOf(state).find((duplicate) => duplicate.id === id)!;
  const others = limits.filter((limit) => `${limit.id}:${limit.values.amount}` !== optionId);
  const lost = new Set(others.map((limit) => limit.id));
  const kept = limits.find((limit) => !lost.has(limit.id))!;
  const now = context.now();
  await writeKeptLimit(sql, context, state, kept);
  for (const limit of others) {
    const counted = state.states.get(limit.id)?.moves ?? [];
    await saveLimitRow(sql, context, limit.id, limit.values, {
      ...limit.values,
      moves: counted,
      without: knownMoves(state, limit.id).filter((move) => !counted.includes(move)),
      updated_at: now,
      deleted_at: now,
    });
  }
  for (const { id: moveId, values } of state.allMoves) {
    const sides = [values.source_id, values.target_id];
    const usesLost = sides.some((side) => lost.has(side));
    if (values.deleted_at !== null || !(usesLost || sides.includes(kept.id))) continue;
    const deletedAt = usesLost ? now : null;
    await writeMove(sql, context, state, moveId, {
      ...values,
      updated_at: now,
      deleted_at: deletedAt,
    });
  }
}

function causeOf(kind: BudgetQuestion['kind']): WarningCause {
  if (kind === 'move') return 'limit_moved';
  return kind === 'limit' || kind === 'duplicate' || kind === 'start_day'
    ? 'limit_changed'
    : 'record';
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
      causeOf(question.kind),
      async (): Promise<SelectionResult> => {
        if (question.kind === 'move') {
          await answerMove(sql, context, answer);
          return 'saved';
        }
        if (question.kind === 'duplicate') {
          await keepOneLimit(sql, context, answer);
          return 'saved';
        }
        if (question.kind === 'refunded_deletion') {
          const answerOf = optionId.startsWith('keep:') ? keepRefundedExpense : deleteKeptRefunds;
          await answerOf(sql, context, question.expenseId);
          return 'saved';
        }
        if (question.kind === 'refunds') return 'changed';
        const item = { type: question.kind, id };
        return selectVersion(sql, context, { item, versionId: optionId, seen });
      },
    );
    return { result, warnings };
  });
}
