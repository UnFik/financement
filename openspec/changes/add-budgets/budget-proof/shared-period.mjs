import { evaluate, rules } from './moveRules.mjs';
import { createRandom, createReport } from './product.mjs';
import { changeStartDay, emptyPlan, idOf, limitsIn, newLimit, periodAt, startOf } from './startDayRules.mjs';

const report = createReport('two limits in one period, with moves');
const categories = ['food', 'fun', 'home'];
let hiddenMoves = 0;
let countedMoves = 0;
let controlFailures = 0;

function view(limits, moves, plan, isRuleUsed) {
  const starts = new Set(limits.map((limit) => startOf(limit, plan)));
  const chosen = new Map();
  for (const start of starts) {
    for (const [category, limit] of limitsIn(limits, plan, periodAt(start, plan.changes)).chosen) {
      if (!limit.isInherited) chosen.set(`${start}|${category}`, limit);
    }
  }
  const visible = new Set([...chosen.values()].map(idOf));
  const hidden = new Set(limits.map(idOf).filter((id) => !visible.has(id)));
  const versions = new Map(limits.map((limit) => [
    idOf(limit),
    { place: limit.place, values: { amount: limit.amount, moves: [], without: [], deleted_at: null } },
  ]));
  const result = evaluate(versions, moves, isRuleUsed ? { ...rules, hidden } : rules);
  const totals = {};
  for (const limit of chosen.values()) {
    const start = startOf(limit, plan);
    totals[start] ??= { typed: 0, limit: 0 };
    totals[start].typed += limit.amount;
    totals[start].limit += result.states.get(idOf(limit)).limit;
  }
  return { totals, result, hidden };
}

for (let seed = 1; seed <= 3000; seed += 1) {
  const random = createRandom(seed);
  const today = '2026-12-21';
  const plans = [0, 1].map(() => {
    let plan = emptyPlan;
    for (let step = random.below(3); step >= 0; step -= 1) plan = changeStartDay(plan, 1 + random.below(31), today);
    return plan;
  });
  const limits = [];
  const add = (limit) => {
    if (!limits.some((it) => idOf(it) === idOf(limit))) limits.push(limit);
  };
  for (const plan of [...plans, emptyPlan]) {
    for (const category of categories) {
      for (const isNext of [false, true]) {
        if (random.chance(0.6)) add(newLimit(plan, category, 100 + random.below(900), today, isNext));
      }
    }
  }
  const order = limits.map((limit) => ({ limit, key: random.below(1e9) })).sort((a, b) => a.key - b.key);
  order.forEach(({ limit }, index) => { limit.place = index + 1; });
  limits.sort((a, b) => a.place - b.place);
  const moves = [];
  for (let count = random.below(5); count > 0 && limits.length > 0; count -= 1) {
    const source = random.pick(limits);
    const target = limits.find((it) => it.tag === source.tag && it.period_start === source.period_start && it !== source);
    if (!target) continue;
    const [from, to] = [idOf(source), idOf(target)];
    if (moves.some(({ values }) => [values.source, values.target].some((id) => id === from || id === to))) continue;
    const baseOf = ({ amount }) => ({ typed: amount, limit: amount, moves: [], is_deleted: false });
    const place = limits.length + moves.length + 1;
    moves.push({
      id: `m${place}`, place, first: place, made: place,
      values: {
        source: from, target: to, amount: 10 + random.below(80), over: [], instead_of: [], turn: 0,
        is_based_again: false, deleted_at: null, bases: { [from]: baseOf(source), [to]: baseOf(target) },
      },
    });
  }
  for (const plan of plans) {
    const { totals, result, hidden } = view(limits, moves, plan, true);
    for (const total of Object.values(totals)) report.same(`seed ${seed}: the total limit`, total.limit, total.typed);
    for (const { values, id } of moves) {
      const isHidden = hidden.has(values.source) || hidden.has(values.target);
      report.same(`seed ${seed}: a move counts or has a mark`, [result.counted.includes(id), result.marks.some((it) => it.move === id)], [!isHidden, isHidden]);
      if (isHidden) hiddenMoves += 1;
      else countedMoves += 1;
    }
    const without = view(limits, moves, plan, false).totals;
    if (Object.values(without).some(({ typed, limit }) => typed !== limit)) controlFailures += 1;
  }
}

report.end({ 'a move with a limit that is not shown counts': controlFailures });
console.log(`${countedMoves} moves counted, ${hiddenMoves} moves wait with a mark`);
