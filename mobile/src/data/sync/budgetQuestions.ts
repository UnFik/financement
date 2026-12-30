import { budgetStateOf, readBudgetState, type BudgetState } from '@/data/budgets/budgetState';
import { startDayId } from '@/data/budgets/ids';
import { writeMove } from '@/data/budgets/moves';
import { saveLimitRow, toChanges, type StoredChange } from '@/data/budgets/rows';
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
import { keptSide, type KeptSide } from '@/domain/budgets/keptSide';
import { startOfLimit } from '@/domain/budgets/periodLimits';
import { twinGroups, type TwinGroup } from '@/domain/budgets/twinGroups';
import type { LocalDate } from '@/domain/localDate';
import { periodAt, type StartDayHistory } from '@/domain/period';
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
import {
  countPhonesOfItems,
  readPhoneNames,
  readPhoneOfItem,
  type PhoneOf,
  type PhoneOfChange,
} from './phoneOfItem';
import type { SyncContext } from './syncState';
import {
  listRefundQuestionItems,
  readRefundQuestions,
  type RefundQuestion,
} from './refundQuestions';
import type { HistoryPart } from './items';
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
  readonly historyBefore: StartDayHistory | null;
};

export interface UsedMovesOption {
  readonly id: string;
  readonly writtenId: string;
  readonly moves: readonly MoveOption[];
  readonly replacedIds: readonly string[];
}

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
      readonly kind: 'group';
      readonly id: string;
      readonly periodStart: LocalDate;
      readonly shownId: string;
      readonly options: readonly KeptLimitsOption[];
    }
  | {
      readonly kind: 'move';
      readonly id: string;
      readonly phoneCount: number;
      readonly options: readonly QuestionMoveOption[];
    };

export type QuestionMoveOption = MoveOption | UsedMovesOption | KeptLimitsOption;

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

interface Group extends TwinGroup {
  readonly id: string;
  readonly periodStart: LocalDate;
}

const isLive = ({ values }: PlacedLimit) => values.deleted_at === null;

function groupsOf(state: BudgetState): Group[] {
  return state.periods().flatMap((period) =>
    twinGroups(state.inPeriod(period).own, state.allMoves).map((group) => ({
      ...group,
      id: `group:${period.start}:${group.categoryIds.join(',')}`,
      periodStart: period.start,
    })),
  );
}

function liveLimits(state: BudgetState, periodStart: LocalDate, categoryIds: readonly string[]) {
  const { own } = state.inPeriod(periodAt(periodStart, state.plan.changes));
  return own.filter((limit) => isLive(limit) && categoryIds.includes(limit.values.category_id));
}

function duplicatesOf(state: BudgetState): Duplicate[] {
  return state.periods().flatMap((period) =>
    state.inPeriod(period).duplicates.map((categoryId) => ({
      id: `duplicate:${period.start}:${categoryId}`,
      categoryId,
      periodStart: period.start,
      limits: liveLimits(state, period.start, [categoryId]),
    })),
  );
}

function sideOf(
  state: BudgetState,
  periodStart: LocalDate,
  categoryIds: readonly string[],
  keptIds: readonly string[],
  now: number,
): KeptSide {
  const kept = new Set(keptIds);
  const lost = liveLimits(state, periodStart, categoryIds).filter(({ id }) => !kept.has(id));
  return keptSide(state, kept, new Set(lost.map(({ id }) => id)), now);
}

function amountsAfter(state: BudgetState, side: KeptSide) {
  const after = budgetStateOf(
    state.plan,
    state.limits.map((limit) => {
      const values = side.limits.get(limit.id);
      return values ? { ...limit, values, place: null } : limit;
    }),
    state.allMoves.map((move) => {
      const values = side.moves.get(move.id);
      return values ? { ...move, values, place: null } : move;
    }),
  );
  return (limitId: string) => money(after.states.get(limitId)!.limit);
}

async function findOfState(sql: Sql) {
  const hasCause = await sql.first(
    'SELECT id FROM limit_moves UNION ALL SELECT id FROM start_day LIMIT 1',
  );
  if (!hasCause) return null;
  const state = await readBudgetState(sql);
  const asked = new Set((await versionQuestions(sql)).map(({ item }) => item.id));
  const allGroups = groupsOf(state);
  const isGrouped = (periodStart: LocalDate, categoryId: string) =>
    allGroups.some(
      (group) => group.periodStart === periodStart && group.categoryIds.includes(categoryId),
    );
  const groups = allGroups.filter(
    ({ periodStart, categoryIds }) =>
      !state
        .inPeriod(periodAt(periodStart, state.plan.changes))
        .own.some(({ id, values }) => categoryIds.includes(values.category_id) && asked.has(id)),
  );
  const duplicates = duplicatesOf(state).filter(
    ({ periodStart, categoryId, limits }) =>
      !isGrouped(periodStart, categoryId) && !limits.some(({ id }) => asked.has(id)),
  );
  return { state, conflicts: conflictsOf(state), duplicates, groups };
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
    ...[...(found?.groups ?? []), ...(found?.conflicts ?? [])].map(({ moveId }) => ({
      type: 'move' as const,
      id: moveId,
    })),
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

function historyBefore(history: readonly HistoryPart[]): StartDayHistory | null {
  const part = history.find(({ item }) => item === undefined);
  if (!part) return null;
  return toChanges((part.before?.changes ?? []) as unknown as StoredChange[]);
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
      historyBefore: historyBefore(known.contents.get(id)?.history ?? []),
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
  const moves: MoveOption[] = [];
  for (const id of [moveId, ...rivalIds]) moves.push(await moveOption(id));
  const used = conflict.isOneExcess ? usedMoves(state, moves) : null;
  const options: QuestionMoveOption[] = used ? [...moves, used] : [...moves];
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
  if (kept.length > 0) options.push({ id: keptId(kept), limits: kept });
  const phoneCount = await countPhonesOfItems(sql, [
    ...moves.map((move) => ({ type: 'move' as const, id: move.moveId })),
    ...kept.map((limit) => ({ type: 'limit' as const, id: limit.limitId })),
  ]);
  return { kind: 'move', id: moveId, phoneCount, options };
}

function usedMoves(state: BudgetState, moves: readonly MoveOption[]): UsedMovesOption | null {
  const counted = state.counted.flatMap((id) => moves.filter((move) => move.moveId === id));
  const last = counted.at(-1);
  if (!last || counted.length < 2) return null;
  return {
    id: `used:${counted.map(({ moveId }) => moveId).join(',')}`,
    writtenId: last.moveId,
    moves: counted,
    replacedIds: moves.filter((move) => !counted.includes(move)).map(({ moveId }) => moveId),
  };
}

async function toSideLimits(
  sql: Sql,
  state: BudgetState,
  phoneOf: PhoneOf,
  { periodStart, categoryIds }: { periodStart: LocalDate; categoryIds: readonly string[] },
  keptIds: readonly string[],
  now: number,
): Promise<LimitAmount[]> {
  const amountOf = amountsAfter(state, sideOf(state, periodStart, categoryIds, keptIds, now));
  const limits: LimitAmount[] = [];
  for (const limitId of keptIds) {
    const { values } = state.limits.find(({ id }) => id === limitId)!;
    limits.push({
      ...summaryOf(state, limitId, values),
      ...(await readPhoneOfItem(sql, phoneOf, { type: 'limit', id: limitId })),
      amount: amountOf(limitId),
      isDeleted: false,
      time: changeTimeOf(values),
    });
  }
  return limits;
}

const keptId = (limits: readonly LimitAmount[]) =>
  `limits:${limits.map((it) => `${it.limitId}:${it.amount.amount}:${it.isDeleted}`).join(',')}`;

async function toDuplicateQuestion(
  sql: Sql,
  state: BudgetState,
  phoneOf: PhoneOf,
  { id, categoryId, periodStart, limits }: Duplicate,
  now: number,
): Promise<BudgetQuestion> {
  const options: VersionOption[] = [];
  const scope = { periodStart, categoryIds: [categoryId] };
  for (const limit of limits) {
    const [kept] = await toSideLimits(sql, state, phoneOf, scope, [limit.id], now);
    options.push({ id: `${limit.id}:${kept!.amount.amount}`, ...kept! });
  }
  return { kind: 'duplicate', id, categoryId, periodStart, shownId: options[0]!.id, options };
}

async function toGroupQuestion(
  sql: Sql,
  state: BudgetState,
  phoneOf: PhoneOf,
  group: Group,
  now: number,
): Promise<BudgetQuestion> {
  const options: KeptLimitsOption[] = [];
  for (const side of group.sides) {
    const limits = await toSideLimits(sql, state, phoneOf, group, side, now);
    options.push({ id: keptId(limits), limits });
  }
  const { id, periodStart } = group;
  return { kind: 'group', id, periodStart, shownId: options[0]!.id, options };
}

async function readBudgetQuestions(sql: Sql, now: number): Promise<BudgetQuestion[]> {
  const versions = await versionQuestions(sql);
  const found = await findOfState(sql);
  const phoneOf = await readPhoneNames(sql);
  const refunds = await readRefundQuestions(sql, phoneOf);
  const derived = [found?.conflicts, found?.duplicates, found?.groups];
  if (versions.length === 0 && derived.every((it) => !it?.length)) {
    return refunds;
  }
  const state = found?.state ?? (await readBudgetState(sql));
  const questions = versions.flatMap((question) =>
    question.item.type === 'start_day'
      ? toStartDayQuestion(phoneOf, question)
      : toLimitQuestion(state, phoneOf, question),
  );
  for (const duplicate of found?.duplicates ?? []) {
    questions.push(await toDuplicateQuestion(sql, state, phoneOf, duplicate, now));
  }
  for (const group of found?.groups ?? []) {
    questions.push(await toGroupQuestion(sql, state, phoneOf, group, now));
  }
  for (const conflict of found?.conflicts ?? []) {
    questions.push(await toMoveQuestion(sql, state, phoneOf, conflict));
  }
  return [...questions, ...refunds];
}

export async function listBudgetQuestions(context: SyncContext): Promise<BudgetQuestion[]> {
  await prepareWaitingEdits(context);
  return context.database.write((sql) => readBudgetQuestions(sql, context.now()));
}

async function answerMove(
  sql: Sql,
  context: SyncContext,
  { id }: BudgetAnswer,
  option: QuestionMoveOption,
): Promise<void> {
  const state = await readBudgetState(sql);
  const conflict = conflictsOf(state).find(({ moveId }) => moveId === id)!;
  const isKeptLimits = 'limits' in option;
  const moveId = isKeptLimits ? id : 'writtenId' in option ? option.writtenId : option.moveId;
  const present = state.allMoves.find((move) => move.id === moveId)!.values;
  const rivalIds = 'writtenId' in option ? option.replacedIds : replacedBy(conflict, moveId);
  const selected: MoveValues | null = isKeptLimits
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

async function keepSide(
  sql: Sql,
  context: SyncContext,
  periodStart: LocalDate,
  categoryIds: readonly string[],
  keptIds: readonly string[],
): Promise<void> {
  const state = await readBudgetState(sql);
  const side = sideOf(state, periodStart, categoryIds, keptIds, context.now());
  for (const [id, values] of side.limits) {
    const before = state.limits.find((limit) => limit.id === id)!.values;
    await saveLimitRow(sql, context, id, before, values);
  }
  for (const [id, values] of side.moves) await writeMove(sql, context, state, id, values);
}

function causeOf(kind: BudgetQuestion['kind']): WarningCause {
  if (kind === 'move') return 'limit_moved';
  return kind === 'refund' || kind === 'refunds' || kind === 'refunded_deletion'
    ? 'record'
    : 'limit_changed';
}

export function chooseBudgetAnswer(
  context: SyncContext,
  answer: BudgetAnswer,
): Promise<BudgetAnswerResult> {
  const { id, optionId, seen } = answer;
  return context.database.write(async (sql) => {
    const question = (await readBudgetQuestions(sql, context.now())).find((it) => it.id === id);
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
          const chosen = question.options.find((option) => option.id === optionId)!;
          await answerMove(sql, context, answer, chosen);
          return 'saved';
        }
        if (question.kind === 'duplicate') {
          const { periodStart, categoryId, options } = question;
          const { limitId } = options.find((option) => option.id === optionId)!;
          await keepSide(sql, context, periodStart, [categoryId], [limitId]);
          return 'saved';
        }
        if (question.kind === 'group') {
          const { limits } = question.options.find((option) => option.id === optionId)!;
          const categoryIds = limits.map(({ categoryId }) => categoryId);
          const keptIds = limits.map(({ limitId }) => limitId);
          await keepSide(sql, context, question.periodStart, categoryIds, keptIds);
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
