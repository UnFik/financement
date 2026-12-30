const placeOf = (move) => (move.values.is_based_again ? move.place : move.first) ?? Infinity;
const isBefore = (first, second) => {
  const [one, other] = [placeOf(first), placeOf(second)];
  return one === other ? first.made - second.made : one - other;
};
const sameSet = (first, second) => first.length === second.length && first.every((it) => second.includes(it));
const sameState = (state, base) =>
  state.typed === base.typed && state.limit === base.limit && sameSet(state.moves, base.moves);

export const rules = { order: true, base: true, halves: false };

export function evaluate(limits, moves, use = rules) {
  const states = new Map();
  for (const [id, { values, place }] of limits) {
    states.set(id, {
      typed: values.amount,
      limit: values.amount,
      moves: [...values.moves],
      own: values,
      place: place ?? Infinity,
      isDeleted: typeof values.deleted_at === 'number',
      waiting: null,
    });
  }
  const isKept = ({ values }) => typeof values.deleted_at !== 'number';
  const kept = moves.filter(isKept);
  const excluded = new Map();
  const byChoice = [...moves].sort(
    (a, b) => Number(isKept(b)) - Number(isKept(a)) ||
      b.values.turn - a.values.turn ||
      (a.place ?? Infinity) - (b.place ?? Infinity),
  );
  for (const move of byChoice) {
    if (excluded.has(move.id)) continue;
    for (const id of move.values.instead_of) {
      const other = moves.find((it) => it.id === id);
      const isAnswered = !isKept(move) && other?.values.instead_of.includes(move.id);
      if (!excluded.has(id) && !isAnswered) excluded.set(id, move.id);
    }
  }
  const gone = new Set([...excluded.keys(), ...moves.filter((it) => !isKept(it)).map(({ id }) => id)]);
  const isMade = (base) => base.limit === base.typed || base.moves.every((id) => counted.includes(id));
  const isClean = (base, own) =>
    isMade(base) && own.moves.every((id) => base.moves.includes(id) || gone.has(id));
  const counted = [];
  const marks = [];
  const quiet = [];
  const known = new Set(moves.map(({ id }) => id));
  const inOrder = use.order ? [...kept].sort(isBefore) : kept;
  for (const move of inOrder) {
    const { source, target, amount, bases, instead_of: insteadOf, over } = move.values;
    const hidden = [source, target].filter((id) => use.hidden?.has(id));
    if (hidden.length > 0) {
      marks.push({ move: move.id, limits: hidden });
      continue;
    }
    if (excluded.has(move.id)) {
      if (insteadOf.includes(excluded.get(move.id))) marks.push({ move: move.id, limits: [source, target] });
      continue;
    }
    const sides = [source, target].map((id) => {
      const state = states.get(id);
      if (!state) return { isMissing: true };
      const base = bases[id];
      if (state.own.moves.includes(move.id)) return { state, isInside: true };
      if (!use.base || (state.isDeleted === (base.is_deleted ?? false) && sameState(state, base))) return { state, isEqual: true };
      const isSelected = over.some(
        (it) =>
          it.limit_id === id &&
          it.typed === state.own.amount &&
          it.is_deleted === state.isDeleted &&
          sameSet(it.moves, state.own.moves),
      );
      const knows = state.own.without.includes(move.id);
      const isTypedLater = !knows && (state.isDeleted || state.place > placeOf(move));
      const isUntouched = state.limit === state.own.amount && sameSet(state.moves, state.own.moves);
      if (isUntouched && isClean(base, state.own) && (isSelected || isTypedLater)) return { state, base, isEqual: true, isSelected };
      return { state };
    });
    const isEarly = sides.some(({ isMissing }) => isMissing) || Object.values(bases).some((base) => base.moves.some((id) => !known.has(id)));
    if (isEarly) {
      quiet.push(move.id);
      continue;
    }
    if (!sides.every(({ isInside, isEqual }) => isInside || isEqual)) {
      if (!use.halves) {
        marks.push({ move: move.id, limits: [source, target].filter((_, i) => !sides[i].isInside && !sides[i].isEqual) });
        continue;
      }
    }
    counted.push(move.id);
    sides.forEach(({ state, base, isInside, isEqual, isSelected }, i) => {
      if (isInside || !isEqual) return;
      if (base) {
        if (!isSelected) {
          state.waiting = { typed: state.own.amount, isDeleted: state.isDeleted };
          marks.push({ move: move.id, limits: [[source, target][i]] });
        }
        Object.assign(state, { typed: base.typed, limit: base.limit, moves: [...base.moves], isDeleted: false });
      }
      state.isDeleted = false;
      state.limit += i === 0 ? -amount : amount;
      state.moves.push(move.id);
    });
  }
  return { states, counted, marks, quiet, isClean };
}
