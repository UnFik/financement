import { createHash } from 'node:crypto';
import { createRandom, createReport, load } from './product.mjs';
import { Phone, Server } from './phones.mjs';
import { evaluate, rules } from './moveRules.mjs';

const { comparisonKey } = await load('domain/sync/values');
const report = createReport('moves');
const order = ['limit', 'move'];
const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 12);
let clock = 0;

class BudgetPhone extends Phone {
  constructor(name, server) {
    super(name, server, order);
  }

  view(use = rules) {
    const moves = this.items('move').map((id) => ({ id, ...this.shown(id), made: this.shown(id).values.created_at }));
    const isKnown = (id) => moves.some((move) => move.id === id);
    const limits = new Map();
    for (const id of this.items('limit')) {
      const shown = this.shown(id);
      if (shown.values.moves.every(isKnown)) limits.set(id, shown);
      else if (this.last?.has(id)) limits.set(id, this.last.get(id));
    }
    this.last = limits;
    return evaluate(limits, moves, use);
  }

  amounts(use) {
    return Object.fromEntries(
      [...this.view(use).states].filter(([, it]) => !it.isDeleted).map(([id, { limit }]) => [id, limit]).sort(),
    );
  }

  type(id, amount) {
    const { states, counted } = this.view();
    const state = states.get(id);
    const touching = this.items('move').filter((move) => {
      const { values } = this.shown(move);
      return [values.source, values.target].includes(id) && typeof values.deleted_at !== 'number';
    });
    const moves = state ? [...state.moves] : [];
    const without = touching.filter((move) => !counted.includes(move) && !moves.includes(move));
    this.write('limit', id, { amount, moves, without, updated_at: (clock += 1) });
  }

  remove(id) {
    const state = this.view().states.get(id);
    this.type(id, state.typed);
    this.write('limit', id, { ...this.shown(id).values, deleted_at: (clock += 1) });
  }

  move(source, target, amount) {
    const { states } = this.view();
    const baseOf = ({ typed, limit, moves }) => ({ typed, limit, moves: [...moves].sort() });
    const bases = { [source]: baseOf(states.get(source)), [target]: baseOf(states.get(target)) };
    const id = `move-${hash(comparisonKey('move', { source, target, amount, bases }))}`;
    this.write('move', id, { source, target, amount, bases, over: [], instead_of: [], turn: 0, created_at: (clock += 1) });
    return id;
  }

  selectMove(id, others = []) {
    const rivals = this.items('move').map((it) => this.shown(it).values.turn);
    const values = { ...this.shown(id).values, turn: Math.max(...rivals) + 1 };
    const insteadOf = [...new Set([...values.instead_of, ...others])].filter((it) => it !== id).sort();
    this.write('move', id, { ...values, instead_of: insteadOf });
    const { states, counted } = this.view();
    if (counted.includes(id) && !states.get(values.source).waiting && !states.get(values.target).waiting) return;
    const over = [];
    const bases = { ...values.bases };
    for (const limit of [values.source, values.target]) {
      const state = states.get(limit);
      if (state.own.moves.includes(id) || (counted.includes(id) && !state.waiting)) continue;
      const base = bases[limit];
      const isPlain = state.waiting || (state.limit === state.own.amount && state.moves.length === state.own.moves.length);
      const others = state.own.moves.every((it) => base.moves.includes(it) || insteadOf.includes(it));
      if (isPlain && others && base.limit === base.typed) {
        const isDeleted = state.waiting ? state.waiting.isDeleted : state.isDeleted;
        over.push({ limit_id: limit, typed: state.own.amount, moves: state.own.moves, is_deleted: isDeleted });
      } else {
        const own = state.moves.includes(id) ? values.amount : 0;
        bases[limit] = {
          typed: state.typed,
          limit: state.limit + (limit === values.source ? own : -own),
          moves: state.moves.filter((it) => it !== id).sort(),
          is_deleted: state.isDeleted,
        };
      }
    }
    const isBasedAgain = JSON.stringify(bases) !== JSON.stringify(values.bases);
    this.write('move', id, {
      ...values,
      bases,
      over,
      instead_of: insteadOf,
      is_based_again: values.is_based_again || isBasedAgain,
      created_at: isBasedAgain ? (clock += 1) : values.created_at,
    });
  }

  selectLimit(id) {
    this.write('move', id, { ...this.shown(id).values, deleted_at: (clock += 1) });
  }
}

const start = (amounts) => {
  const server = new Server();
  const phones = ['A', 'B', 'C'].map((name) => new BudgetPhone(name, server));
  Object.entries(amounts).forEach(([id, amount]) => phones[0].type(id, amount));
  phones[0].send();
  phones.forEach((phone) => phone.receive());
  return { server, phones };
};
const settle = (phones, use) => {
  phones.forEach((phone) => phone.send());
  phones.forEach((phone) => phone.receive());
  const [first] = phones;
  for (const phone of phones) report.same('all phones are equal', phone.view(use), first.view(use));
};
const all = { food: 2500, fun: 1000, travel: 1200, shop: 1800 };
const totalOf = (amounts) => Object.values(amounts).reduce((sum, amount) => sum + amount, 0);

{
  const { phones } = start(all);
  const [a, b] = phones;
  const move = a.move('fun', 'food', 180);
  b.type('fun', 900);
  b.send();
  settle(phones);
  report.same('source changed, shown', [a.amounts(), a.view().marks], [{ ...all, fun: 900 }, [{ move, limits: ['fun'] }]]);
  a.selectMove(move);
  settle(phones);
  report.same('source changed, move selected', [b.amounts(), b.view().marks], [{ ...all, food: 2680, fun: 820 }, []]);
}
{
  const { phones } = start(all);
  const [a, b] = phones;
  const move = a.move('fun', 'food', 180);
  b.type('fun', 900);
  a.send();
  settle(phones);
  report.same('move first, shown', [a.amounts(), a.view().marks], [{ ...all, food: 2680, fun: 820 }, [{ move, limits: ['fun'] }]]);
  b.selectLimit(move);
  settle(phones);
  report.same('move first, limit selected', [a.amounts(), a.view().marks], [{ ...all, fun: 900 }, []]);
}
{
  const { phones } = start(all);
  const [a, b] = phones;
  const first = a.move('fun', 'food', 180);
  const second = b.move('travel', 'food', 180);
  b.send();
  settle(phones);
  report.same('two sources, shown', [a.amounts(), a.view().marks.length], [{ ...all, food: 2680, travel: 1020 }, 1]);
  report.same('two sources, total', totalOf(a.amounts()), 6500);
  a.selectMove(first, [second]);
  settle(phones);
  report.same('two sources, selected', [b.amounts(), b.view().marks, totalOf(b.amounts())], [{ ...all, food: 2680, fun: 820 }, [], 6500]);
}
{
  const { phones } = start(all);
  const [a, b] = phones;
  const first = a.move('fun', 'food', 180);
  const second = b.move('travel', 'food', 180);
  settle(phones);
  a.selectMove(second, [first]);
  b.selectMove(first, [second]);
  settle(phones);
  report.same('two different selections', [a.amounts(), a.view().marks.length], [{ ...all, food: 2680, travel: 1020 }, 1]);
}
{
  const { phones } = start(all);
  const [a, b] = phones;
  a.move('fun', 'food', 180);
  b.move('fun', 'food', 180);
  settle(phones);
  report.same('same move', [a.amounts(), a.view().marks, a.items('move').length], [{ ...all, food: 2680, fun: 820 }, [], 1]);
}
{
  const { phones } = start(all);
  const [a, b] = phones;
  a.move('fun', 'food', 180);
  a.type('food', 3000);
  settle(phones);
  report.same('typed after a move', [b.amounts(), b.view().states.get('food').typed, b.view().states.get('fun').typed], [{ ...all, food: 3000, fun: 820 }, 3000, 1000]);
}
{
  const { phones } = start(all);
  const [a, b] = phones;
  a.move('fun', 'food', 180);
  a.move('fun', 'food', 20);
  settle(phones);
  report.same('two moves in a row', b.amounts(), { ...all, food: 2700, fun: 800 });
  a.remove('fun');
  settle(phones);
  report.same('source deleted after a move', [b.amounts(), b.view().marks], [{ food: 2700, travel: 1200, shop: 1800 }, []]);
}
for (const isMoveFirst of [true, false]) {
  const { phones } = start(all);
  const [a, b] = phones;
  const move = a.move('fun', 'food', 180);
  b.remove('fun');
  (isMoveFirst ? a : b).send();
  settle(phones);
  report.same('move against a deletion', [a.amounts(), a.view().marks.length], [{ ...all, food: 2680, fun: 820 }, 1]);
  a.selectMove(move);
  settle(phones);
  report.same('move over a deletion', [b.amounts(), b.view().marks], [{ ...all, food: 2680, fun: 820 }, []]);
}
{
  const { phones } = start({ food: 2500, fun: 180 });
  phones[0].move('fun', 'food', 180);
  settle(phones);
  report.same('complete limit moved', phones[1].amounts(), { food: 2680, fun: 0 });
}

const marksOf = (view, id) => view.marks.filter(({ move }) => move === id).length;

function randomRuns(count, use, isCounted) {
  let bad = 0;
  let counted = 0;
  let marked = 0;
  let selected = 0;
  let answered = 0;
  let stops = 0;
  const check = (isGood, name = 'random') => {
    if (!isGood) bad += 1;
    if (isCounted) report.same(name, isGood, true);
  };
  for (let seed = 1; seed <= count; seed += 1) {
    const random = createRandom(seed);
    const { phones, server } = start(all);
    const hasTyping = seed % 2 === 0;
    const names = Object.keys(all);
    for (let step = 0; step < 24; step += 1) {
      const phone = random.pick(phones);
      const view = phone.view(use);
      const kind = random.below(10);
      const usable = names.filter((id) => view.states.get(id) && !view.states.get(id).isDeleted);
      if (kind < 4 && usable.length > 1) {
        const from = random.pick(usable);
        const to = random.pick(usable.filter((id) => id !== from));
        const amount = 10 * (1 + random.below(9));
        if (view.states.get(from).limit >= amount) phone.move(from, to, amount);
      } else if (kind === 4 && hasTyping) phone.type(random.pick(names), 100 * (5 + random.below(20)));
      else if (kind === 5 && hasTyping && usable.length > 2) phone.remove(random.pick(usable));
      else if (kind === 6 && view.marks.length > 0) {
        const { move } = random.pick(view.marks);
        const values = phone.shown(move).values;
        const rivals = view.counted.filter((id) => {
          const other = phone.shown(id).values;
          return [other.source, other.target].some((it) => [values.source, values.target].includes(it));
        });
        if (random.chance(0.5)) {
          const alone = marksOf(phone.view(use), move);
          phone.selectMove(move, rivals);
          const after = phone.view(use);
          selected += 1;
          if (alone > 0 && marksOf(after, move) === 0 && after.counted.includes(move)) answered += 1;
        }
        else phone.selectLimit(move);
      } else if (kind === 7) phone.send(1 + random.below(3));
      else phone.receive(1 + random.below(3));
      for (const one of phones) {
        const now = one.view(use);
        stops += 1;
        let expected = 0;
        let actual = 0;
        for (const state of now.states.values()) {
          actual += state.limit;
          expected += state.typed;
        }
        for (const id of now.counted) {
          const { source, target, amount } = one.shown(id).values;
          const isIn = (limit) => {
            const state = now.states.get(limit);
            return state.moves.includes(id);
          };
          check(isIn(source) && isIn(target), `both sides ${seed}`);
          const typedWith = (limit) => {
            const state = now.states.get(limit);
            return state.typed === state.own.amount && state.own.moves.includes(id);
          };
          if (typedWith(source)) actual -= amount;
          if (typedWith(target)) actual += amount;
        }
        if (!hasTyping) check(actual === expected && actual === totalOf(all), `total ${seed}`);
        else check([...now.states.values()].every(({ limit, isDeleted }) => isDeleted || limit >= 0), `not negative ${seed}`);
      }
    }
    const before = phones.map((phone) => phone.view(use));
    counted += before[0].counted.length;
    phones.forEach((phone) => phone.send());
    phones.forEach((phone) => phone.receive());
    const [first] = phones;
    const wanted = JSON.stringify([...first.view(use).states]) + JSON.stringify(first.view(use).marks);
    for (const phone of phones) {
      check(JSON.stringify([...phone.view(use).states]) + JSON.stringify(phone.view(use).marks) === wanted, `equal ${seed}`);
      check(phone.queue.length === 0 && phone.view(use).quiet.length === 0, `quiet ${seed}`);
    }
    marked += first.view(use).marks.length;
    check(server.log.length === first.read, `read ${seed}`);
  }
  return { bad, counted, marked, stops, selected, answered };
}

const good = randomRuns(2000, rules, true);
console.log(`random: 2000 runs, ${good.stops} views, ${good.counted} moves counted and ${good.marked} marks at the end, ${good.answered} of ${good.selected} selections of a move answered the question`);
report.end({
  'one half of a move counts': randomRuns(300, { ...rules, halves: true }).bad,
  'the base is not compared': (() => {
    const { phones } = start(all);
    phones[0].move('fun', 'food', 180);
    phones[1].move('travel', 'food', 180);
    phones.forEach((phone) => phone.send());
    return phones[2].receive(), phones[2].amounts({ ...rules, base: false }).food === 2680 ? 0 : 1;
  })(),
});
