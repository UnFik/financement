import type { LimitValues, MoveValues, PlacedLimit, PlacedMove } from './budgetValues';
import { isReceivedAfter, type MoveResult } from './moveState';

export interface KeptSideInput extends Pick<MoveResult, 'states'> {
  readonly limits: readonly PlacedLimit[];
  readonly allMoves: readonly PlacedMove[];
}

export interface KeptSide {
  readonly limits: ReadonlyMap<string, LimitValues>;
  readonly moves: ReadonlyMap<string, MoveValues>;
}

const sidesOf = ({ values }: PlacedMove) => [values.source_id, values.target_id];

export function keptSide(
  { limits, allMoves, states }: KeptSideInput,
  kept: ReadonlySet<string>,
  lost: ReadonlySet<string>,
  now: number,
): KeptSide {
  const knownBy = (limitId: string) => allMoves.filter((move) => sidesOf(move).includes(limitId));
  const changed = new Map<string, LimitValues>();
  for (const limit of limits.filter(({ id }) => kept.has(id))) {
    const earlier = knownBy(limit.id).filter((move) => !isReceivedAfter(limit, move));
    const without = new Set([...limit.values.without, ...earlier.map(({ id }) => id)]);
    changed.set(limit.id, { ...limit.values, without: [...without], updated_at: now });
  }
  for (const limit of limits.filter(({ id }) => lost.has(id))) {
    const counted = states.get(limit.id)?.moves ?? [];
    changed.set(limit.id, {
      ...limit.values,
      moves: counted,
      without: knownBy(limit.id).flatMap(({ id }) => (counted.includes(id) ? [] : [id])),
      updated_at: now,
      deleted_at: now,
    });
  }
  const moves = new Map<string, MoveValues>();
  for (const move of allMoves) {
    const sides = sidesOf(move);
    const usesLost = sides.some((side) => lost.has(side));
    if (move.values.deleted_at !== null || !(usesLost || sides.some((side) => kept.has(side)))) {
      continue;
    }
    moves.set(move.id, { ...move.values, updated_at: now, deleted_at: usesLost ? now : null });
  }
  return { limits: changed, moves };
}
