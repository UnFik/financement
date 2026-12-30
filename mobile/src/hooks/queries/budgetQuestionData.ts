import { openPeriods, readBudgetState, type BudgetState } from '@/data/budgets/budgetState';
import { listBudgets } from '@/data/budgets/periodBudgets';
import { todayOf } from '@/data/context';
import type { Sql } from '@/data/database/types';
import {
  listBudgetQuestionItems,
  listBudgetQuestions,
  type BudgetQuestion,
  type MoveOption,
  type QuestionMoveOption,
} from '@/data/sync/budgetQuestions';
import type { SyncContext } from '@/data/sync/syncState';
import type { LocalDate } from '@/domain/localDate';
import { selectedMove } from '@/domain/budgets/moveChoice';
import { applyMoves } from '@/domain/budgets/moveState';
import { startOfLimit } from '@/domain/budgets/periodLimits';
import { sumMoney, zeroMoney, type Money } from '@/domain/money';
import { periodAt, type Period, type StartDayHistory } from '@/domain/period';
import { useSyncRead } from './useSyncState';

type MoveQuestion = Extract<BudgetQuestion, { kind: 'move' }>;

export interface LimitLine {
  readonly categoryId: string;
  readonly amount: Money | null;
}

export interface MovePreview {
  readonly period: Period;
  readonly total: Money;
  readonly waiting: readonly string[];
  readonly options: readonly {
    readonly id: string;
    readonly lines: readonly LimitLine[];
    readonly isUsed: boolean;
  }[];
}

export interface BudgetQuestions {
  readonly questions: readonly BudgetQuestion[];
  readonly history: StartDayHistory;
  readonly today: LocalDate;
  readonly moves: ReadonlyMap<string, MovePreview>;
  readonly expenseNames: ReadonlyMap<string, string>;
}

const isMove = (option: QuestionMoveOption): option is MoveOption => 'moveId' in option;

function movesAfter(
  state: BudgetState,
  question: MoveQuestion,
  option: QuestionMoveOption,
  now: number,
) {
  const isKeptLimits = 'limits' in option;
  const moveId = isKeptLimits ? question.id : isMove(option) ? option.moveId : option.writtenId;
  const present = state.allMoves.find(({ id }) => id === moveId);
  const values = isKeptLimits
    ? present && { ...present.values, deleted_at: now }
    : selectedMove({
        limits: state.limits,
        moves: state.allMoves,
        hidden: state.hidden,
        moveId,
        rivalIds: option.replacedIds,
      });
  return state.allMoves.map((move) =>
    move.id === moveId && values ? { ...move, values, place: null } : move,
  );
}

async function previewMove(
  sql: Sql,
  state: BudgetState,
  question: MoveQuestion,
  { now, today }: { now: number; today: LocalDate },
): Promise<MovePreview> {
  const moves = question.options.filter(isMove);
  const kept = question.options.flatMap((option) => ('limits' in option ? option.limits : []));
  const categoryIds = [
    ...new Set([
      ...moves.map(({ targetCategoryId }) => targetCategoryId),
      ...moves.map(({ sourceCategoryId }) => sourceCategoryId),
      ...kept.map(({ categoryId }) => categoryId),
    ]),
  ];
  const source = state.allMoves.find(({ id }) => id === question.id)?.values.source_id;
  const limit = state.limits.find(({ id }) => id === source);
  const period = periodAt(
    limit ? startOfLimit(limit.values, state.plan) : openPeriods(state.plan, today).current.start,
    state.plan.changes,
  );
  const amounts = async (of: BudgetState) =>
    new Map(
      (await listBudgets(sql, of, period)).map(({ category, use }) => [category.id, use.limit]),
    );
  const current = await amounts(state);
  const options = [];
  for (const option of question.options) {
    const changed = movesAfter(state, question, option, now);
    const after = await amounts({
      ...state,
      ...applyMoves(state.limits, changed, state.hidden),
      allMoves: changed,
    });
    const lines = categoryIds.map((categoryId) => ({
      categoryId,
      amount: after.get(categoryId) ?? null,
    }));
    const isUsed = lines.every(
      ({ categoryId, amount }) => current.get(categoryId)?.amount === amount?.amount,
    );
    options.push({ id: option.id, lines, isUsed });
  }
  const inUse = question.options.flatMap((option) => ('writtenId' in option ? option.moves : []));
  const unused = options.flatMap(({ id, isUsed }) =>
    isUsed ? [] : moves.filter((move) => move.id === id && !inUse.includes(move)),
  );
  return {
    period,
    total: sumMoney([...current.values()], zeroMoney.currency),
    waiting:
      kept.length > 0
        ? kept.map(({ categoryId }) => categoryId)
        : unused.map(({ sourceCategoryId }) => sourceCategoryId),
    options,
  };
}

export async function readBudgetQuestionData(context: SyncContext): Promise<BudgetQuestions> {
  const questions = await listBudgetQuestions(context);
  return context.database.write(async (sql) => {
    const state = await readBudgetState(sql);
    const at = { now: context.now(), today: todayOf(context) };
    const moves = new Map<string, MovePreview>();
    const expenseNames = new Map<string, string>();
    for (const question of questions) {
      if (question.kind === 'move') {
        moves.set(question.id, await previewMove(sql, state, question, at));
      }
      if (question.kind === 'refund') {
        const row = await sql.first<{ name: string }>('SELECT name FROM records WHERE id = ?', [
          question.expenseId,
        ]);
        expenseNames.set(question.expenseId, row?.name ?? '');
      }
    }
    return {
      questions,
      history: state.plan.changes,
      today: at.today,
      moves,
      expenseNames,
    };
  });
}

async function readWaiting(context: SyncContext) {
  const items = await listBudgetQuestionItems(context.database);
  if (items.length === 0) return [];
  const { questions, moves } = await readBudgetQuestionData(context);
  return questions.flatMap((question) => {
    const target = { type: question.kind, id: question.id };
    if (question.kind === 'limit' || question.kind === 'duplicate') {
      return [{ ...target, key: `${question.categoryId} ${question.periodStart}` }];
    }
    if (question.kind === 'group') {
      return question.options[0]!.limits.map(({ categoryId }) => ({
        ...target,
        key: `${categoryId} ${question.periodStart}`,
      }));
    }
    if (question.kind === 'move') {
      const move = moves.get(question.id);
      return (move?.waiting ?? []).map((categoryId) => ({
        ...target,
        key: `${categoryId} ${move?.period.start}`,
      }));
    }
    return question.kind === 'start_day' ? [{ ...target, key: 'start_day' }] : [];
  });
}

export function useWaitingBudgets() {
  const { data = [] } = useSyncRead(['waitingBudgets'], readWaiting);
  const find = (key: string) => data.find((item) => item.key === key);
  return {
    limit: (categoryId: string, periodStart: string) => find(`${categoryId} ${periodStart}`),
    startDay: find('start_day'),
  };
}
