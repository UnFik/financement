import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { saveHistory } from '@/data/records/history';
import type { NewWarning } from '@/data/types';
import type { MoveBase, MoveValues } from '@/domain/budgets/budgetValues';
import { moveConflicts } from '@/domain/budgets/moveChoice';
import { moveOffer } from '@/domain/budgets/moveLimit';
import { subtractMoney, type Money } from '@/domain/money';
import type { Period } from '@/domain/period';
import { findShown, openPeriods, readBudgetState, type BudgetState } from './budgetState';
import { moveId } from './ids';
import { writeLimit } from './limits';
import { listBudgets, type PeriodBudget } from './periodBudgets';
import { withBudgetWarnings } from './warnings';

export interface MoveInput {
  readonly targetCategoryId: string;
  readonly sourceCategoryId: string;
  readonly amount: Money;
}

const toCategoryBudget = ({ category, typed, use }: PeriodBudget) => ({
  categoryId: category.id,
  typed,
  moved: subtractMoney(use.limit, typed),
  used: use.used,
});

async function writeOwnLimit(
  sql: Sql,
  context: DataContext,
  state: BudgetState,
  period: Period,
  categoryId: string,
): Promise<BudgetState> {
  const shown = findShown(state, period, categoryId);
  if (!shown?.isInherited) return state;
  await writeLimit(sql, context, state, period, categoryId, {
    amount: shown.now.typed,
    isDeleted: false,
  });
  return readBudgetState(sql);
}

function baseOf(state: BudgetState, period: Period, categoryId: string): [string, MoveBase] {
  const { limit, now } = findShown(state, period, categoryId)!;
  const base = {
    typed: now.typed,
    limit: now.limit,
    moves: [...now.moves].sort(),
    is_deleted: now.isDeleted,
  };
  return [limit.id, base];
}

function waitingMovesInto(state: BudgetState, targetId: string): string[] {
  const limitIds = new Set(state.limits.map(({ id }) => id));
  return moveConflicts(state, state.allMoves, limitIds, state.hidden)
    .filter(({ moveId, rivalIds }) => !rivalIds.length && !state.counted.includes(moveId))
    .map(({ moveId }) => moveId)
    .filter((id) => state.allMoves.find((move) => move.id === id)?.values.target_id === targetId)
    .sort();
}

export async function writeMove(
  sql: Sql,
  context: DataContext,
  state: BudgetState,
  id: string,
  after: MoveValues,
) {
  const before = state.allMoves.find((move) => move.id === id)?.values ?? null;
  await sql.run(
    `INSERT INTO limit_moves
       (id, source_id, target_id, amount, bases, over, instead_of, turn, is_based_again,
        created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET bases = excluded.bases, over = excluded.over,
       instead_of = excluded.instead_of, turn = excluded.turn,
       is_based_again = excluded.is_based_again, created_at = excluded.created_at,
       updated_at = excluded.updated_at, deleted_at = excluded.deleted_at`,
    [
      id,
      after.source_id,
      after.target_id,
      after.amount,
      JSON.stringify(after.bases),
      JSON.stringify(after.over),
      JSON.stringify(after.instead_of),
      after.turn,
      Number(after.is_based_again),
      after.created_at,
      after.updated_at,
      after.deleted_at,
    ],
  );
  await saveHistory(sql, context, { entity: 'move', id, before, after });
}

export function saveMove(
  context: DataContext,
  input: MoveInput,
): Promise<{ isMoved: boolean; warnings: readonly NewWarning[] }> {
  const { targetCategoryId, sourceCategoryId, amount } = input;
  return context.database.write(async (sql) => {
    let state = await readBudgetState(sql);
    const { current } = openPeriods(state.plan, todayOf(context));
    const budgets = await listBudgets(sql, state, current);
    const offer = moveOffer(budgets.map(toCategoryBudget), targetCategoryId);
    const isOffered =
      offer?.amount.amount === amount.amount &&
      offer.sources.some(({ categoryId }) => categoryId === sourceCategoryId);
    if (!isOffered) return { isMoved: false, warnings: [] };
    const { warnings } = await withBudgetWarnings(sql, context, 'limit_moved', async () => {
      for (const categoryId of [sourceCategoryId, targetCategoryId]) {
        state = await writeOwnLimit(sql, context, state, current, categoryId);
      }
      const source = baseOf(state, current, sourceCategoryId);
      const target = baseOf(state, current, targetCategoryId);
      const now = context.now();
      const move: MoveValues = {
        source_id: source[0],
        target_id: target[0],
        amount: amount.amount,
        bases: Object.fromEntries([source, target]),
        over: [],
        instead_of: [],
        turn: 0,
        is_based_again: false,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      };
      const id = moveId(move);
      const waiting = waitingMovesInto(state, target[0]).filter((other) => other !== id);
      await writeMove(sql, context, state, id, { ...move, instead_of: waiting });
    });
    return { isMoved: true, warnings };
  });
}
