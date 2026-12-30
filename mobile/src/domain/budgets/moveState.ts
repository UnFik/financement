import type { MoveBase, PlacedLimit, PlacedMove } from './budgetValues';

export interface LimitState {
  readonly typed: number;
  readonly limit: number;
  readonly moves: readonly string[];
  readonly isDeleted: boolean;
  readonly waiting: { readonly typed: number; readonly isDeleted: boolean } | null;
}

export interface MoveMark {
  readonly moveId: string;
  readonly limitIds: readonly string[];
}

export interface MoveResult {
  readonly states: ReadonlyMap<string, LimitState>;
  readonly counted: readonly string[];
  readonly marks: readonly MoveMark[];
  readonly quiet: readonly string[];
}

type State = { -readonly [Name in keyof LimitState]: LimitState[Name] };

interface Entry {
  readonly state: State;
  readonly limit: PlacedLimit;
}

interface Side {
  readonly id: string;
  readonly state: State | undefined;
  readonly isInside: boolean;
  readonly isFit: boolean;
  readonly isSelected: boolean;
  readonly base: MoveBase | null;
}

const isKept = ({ values }: PlacedMove) => values.deleted_at === null;

const placeOf = ({ values, place, firstPlace }: PlacedMove) =>
  (values.is_based_again ? place : firstPlace) ?? Number.MAX_SAFE_INTEGER;

export const isReceivedAfter = (limit: PlacedLimit, move: PlacedMove) =>
  (limit.place ?? Number.MAX_SAFE_INTEGER) > placeOf(move);

const inServerOrder = (first: PlacedMove, second: PlacedMove) =>
  placeOf(first) - placeOf(second) ||
  first.values.created_at - second.values.created_at ||
  (first.id < second.id ? -1 : 1);

const isSameSet = (first: readonly string[], second: readonly string[]) =>
  first.length === second.length && first.every((id) => second.includes(id));

export function findReplaced(moves: readonly PlacedMove[]): ReadonlyMap<string, string> {
  const replaced = new Map<string, string>();
  const byChoice = [...moves].sort(
    (first, second) =>
      Number(isKept(second)) - Number(isKept(first)) ||
      second.values.turn - first.values.turn ||
      inServerOrder(first, second),
  );
  for (const move of byChoice) {
    if (replaced.has(move.id)) continue;
    for (const id of move.values.instead_of) {
      const other = moves.find((it) => it.id === id);
      const isAnswered = !isKept(move) && other?.values.instead_of.includes(move.id);
      if (!replaced.has(id) && !isAnswered) replaced.set(id, move.id);
    }
  }
  return replaced;
}

export const isMadeState = (base: MoveBase, counted: readonly string[]) =>
  base.limit === base.typed || base.moves.every((id) => counted.includes(id));

function toSide(
  entry: Entry | undefined,
  id: string,
  move: PlacedMove,
  { gone, counted }: { gone: ReadonlySet<string>; counted: readonly string[] },
): Side {
  const side = {
    id,
    state: entry?.state,
    isInside: false,
    isFit: false,
    isSelected: false,
    base: null,
  };
  const base = move.values.bases[id];
  if (!entry || !base) return side;
  const { state, limit } = entry;
  const own = limit.values;
  if (own.moves.includes(move.id)) return { ...side, isInside: true, isFit: true };
  const isEqual =
    state.isDeleted === base.is_deleted &&
    state.typed === base.typed &&
    state.limit === base.limit &&
    isSameSet(state.moves, base.moves);
  if (isEqual) return { ...side, isFit: true };
  const isSelected = move.values.over.some(
    (win) =>
      win.limit_id === id &&
      win.typed === own.amount &&
      win.is_deleted === state.isDeleted &&
      isSameSet(win.moves, state.moves),
  );
  const isTypedLater =
    !own.without.includes(move.id) && (state.isDeleted || isReceivedAfter(limit, move));
  const isUntouched = state.limit === own.amount && isSameSet(state.moves, own.moves);
  const isClean =
    isMadeState(base, counted) && own.moves.every((it) => base.moves.includes(it) || gone.has(it));
  if (isUntouched && isClean && (isSelected || isTypedLater)) {
    return { ...side, isFit: true, isSelected, base };
  }
  return side;
}

export function applyMoves(
  limits: readonly PlacedLimit[],
  moves: readonly PlacedMove[],
  hidden: ReadonlySet<string> = new Set(),
): MoveResult {
  const entries = new Map<string, Entry>(
    limits.map((limit) => [
      limit.id,
      {
        limit,
        state: {
          typed: limit.values.amount,
          limit: limit.values.amount,
          moves: limit.values.moves,
          isDeleted: limit.values.deleted_at !== null,
          waiting: null,
        },
      },
    ]),
  );
  const replaced = findReplaced(moves);
  const gone = new Set([
    ...replaced.keys(),
    ...moves.filter((move) => !isKept(move)).map(({ id }) => id),
  ]);
  const known = new Set(moves.map(({ id }) => id));
  const counted: string[] = [];
  const marks: MoveMark[] = [];
  const quiet: string[] = [];
  for (const move of moves.filter(isKept).sort(inServerOrder)) {
    const { source_id: sourceId, target_id: targetId, amount, bases } = move.values;
    const both = [sourceId, targetId];
    const unshown = both.filter((id) => hidden.has(id));
    if (unshown.length > 0) {
      marks.push({ moveId: move.id, limitIds: unshown });
      continue;
    }
    const winner = replaced.get(move.id);
    if (winner !== undefined) {
      const isOpen =
        move.values.instead_of.includes(winner) &&
        move.values.turn >= (moves.find(({ id }) => id === winner)?.values.turn ?? 0);
      if (isOpen) marks.push({ moveId: move.id, limitIds: both });
      continue;
    }
    const sides = both.map((id) => toSide(entries.get(id), id, move, { gone, counted }));
    const isEarly =
      sides.some(({ state }) => !state) ||
      Object.values(bases).some((base) => base.moves.some((id) => !known.has(id)));
    if (isEarly) {
      quiet.push(move.id);
      continue;
    }
    const unfit = sides.filter(({ isFit }) => !isFit).map(({ id }) => id);
    if (unfit.length > 0) {
      marks.push({ moveId: move.id, limitIds: unfit });
      continue;
    }
    counted.push(move.id);
    sides.forEach(({ id, state, base, isInside, isSelected }) => {
      if (!state || isInside) return;
      if (base) {
        if (!isSelected) {
          state.waiting = {
            typed: entries.get(id)!.limit.values.amount,
            isDeleted: state.isDeleted,
          };
          marks.push({ moveId: move.id, limitIds: [id] });
        }
        state.typed = base.typed;
        state.limit = base.limit;
        state.moves = base.moves;
      }
      state.isDeleted = false;
      state.limit += id === sourceId ? -amount : amount;
      state.moves = [...state.moves, move.id];
    });
  }
  const states = new Map([...entries].map(([id, { state }]) => [id, state as LimitState]));
  return { states, counted, marks, quiet };
}
