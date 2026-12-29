import { isSameValue } from '@/domain/sync/values';
import type { MoveBase, MoveValues, MoveWin, PlacedLimit, PlacedMove } from './budgetValues';
import { applyMoves, type MoveResult } from './moveState';

export interface WaitingLimit {
  readonly limitId: string;
  readonly amount: number;
  readonly isDeleted: boolean;
}

export interface MoveConflict {
  readonly moveId: string;
  readonly rivalIds: readonly string[];
  readonly limits: readonly WaitingLimit[];
}

const sidesOf = ({ values }: PlacedMove) => [values.source_id, values.target_id];

export function moveConflicts(
  { states, counted, marks }: MoveResult,
  moves: readonly PlacedMove[],
  limitIds: ReadonlySet<string>,
  hidden: ReadonlySet<string>,
): MoveConflict[] {
  const marked = new Map<string, Set<string>>();
  for (const { moveId, limitIds } of marks) {
    marked.set(moveId, new Set([...(marked.get(moveId) ?? []), ...limitIds]));
  }
  return [...marked].flatMap(([moveId, markedIds]) => {
    const move = moves.find(({ id }) => id === moveId);
    if (!move || !sidesOf(move).every((side) => limitIds.has(side) && !hidden.has(side))) return [];
    const isRival = (other: PlacedMove) =>
      other.id !== moveId &&
      counted.includes(other.id) &&
      sidesOf(other).some(
        (side) =>
          sidesOf(move).includes(side) && !move.values.bases[side]?.moves.includes(other.id),
      );
    const rivalIds = counted.includes(moveId) ? [] : moves.filter(isRival).map(({ id }) => id);
    const limits = rivalIds.length
      ? []
      : [...markedIds].sort().flatMap((limitId): WaitingLimit[] => {
          const state = states.get(limitId);
          if (!state) return [];
          const { typed: amount, isDeleted } = state.waiting ?? state;
          return [{ limitId, amount, isDeleted }];
        });
    return [{ moveId, rivalIds, limits }];
  });
}

export interface MoveSelection {
  readonly limits: readonly PlacedLimit[];
  readonly moves: readonly PlacedMove[];
  readonly hidden: ReadonlySet<string>;
  readonly moveId: string;
  readonly rivalIds: readonly string[];
}

export function selectedMove({
  limits,
  moves,
  hidden,
  moveId,
  rivalIds,
}: MoveSelection): MoveValues | null {
  const move = moves.find(({ id }) => id === moveId);
  if (!move) return null;
  const turn = Math.max(0, ...moves.map(({ values }) => values.turn)) + 1;
  const insteadOf = [...new Set([...move.values.instead_of, ...rivalIds])]
    .filter((id) => id !== moveId)
    .sort();
  const values: MoveValues = { ...move.values, turn, instead_of: insteadOf };
  const changed = moves.map((it) => (it.id === moveId ? { ...it, values, place: null } : it));
  const { states, counted } = applyMoves(limits, changed, hidden);
  const isCounted = counted.includes(moveId);
  const sides = [values.source_id, values.target_id];
  if (isCounted && sides.every((id) => !states.get(id)?.waiting)) return values;
  const over: MoveWin[] = [];
  const bases: Record<string, MoveBase> = { ...values.bases };
  for (const limitId of sides) {
    const state = states.get(limitId);
    const own = limits.find(({ id }) => id === limitId)?.values;
    const base = bases[limitId];
    if (!state || !own || !base) continue;
    if (own.moves.includes(moveId) || (isCounted && !state.waiting)) continue;
    const isPlain =
      state.waiting !== null ||
      (state.limit === own.amount && state.moves.length === own.moves.length);
    const isKnown = own.moves.every((id) => base.moves.includes(id) || insteadOf.includes(id));
    if (isPlain && isKnown && base.limit === base.typed) {
      over.push({
        limit_id: limitId,
        typed: own.amount,
        moves: own.moves,
        is_deleted: (state.waiting ?? state).isDeleted,
      });
      continue;
    }
    const added = state.moves.includes(moveId) ? values.amount : 0;
    bases[limitId] = {
      typed: state.typed,
      limit: state.limit + (limitId === values.source_id ? added : -added),
      moves: state.moves.filter((id) => id !== moveId).sort(),
      is_deleted: state.isDeleted,
    };
  }
  const isBasedAgain = values.is_based_again || !isSameValue(bases, values.bases);
  return { ...values, bases, over, is_based_again: isBasedAgain };
}
