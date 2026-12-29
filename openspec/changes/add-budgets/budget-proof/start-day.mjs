import { createRandom, createReport, load } from './product.mjs';
import { changeStartDay, emptyPlan, idOf, limitsIn, newLimit, periodAfter, periodAt, startOf } from './startDayRules.mjs';

const { addDays } = await load('domain/localDate');
const { resolveVersions } = await load('domain/sync/versions');
const report = createReport('start day');
const amounts = ({ chosen }) => Object.fromEntries([...chosen].map(([category, { amount }]) => [category, amount]));
const show = (limits, plan, date, use) => {
  const period = periodAt(date, plan.changes);
  return [`${period.start} ${period.end}`, amounts(limitsIn(limits, plan, period, use))];
};
const from1to = (day, today = '2026-12-21') => changeStartDay(emptyPlan, day, today);
const plan25 = from1to(25);
const plan28 = from1to(28);
const planVersions = (plans, choice) =>
  [...plans, ...(choice ? [choice] : [])].map((plan, i) => ({
    id: `v${i}`, phone: `${i}`, place: i + 1, number: 1, kind: 'kept', isOnlyUse: false,
    parents: i < plans.length ? [] : plans.map((_, n) => `v${n}`),
    key: String(plan.changes.at(-1)?.startDay ?? 1), plan,
  }));
const settle = (plans, choice) => {
  const { shown, isQuestion } = resolveVersions(planVersions(plans, choice), new Set());
  return { plan: shown.plan, isQuestion };
};

{
  const asked = settle([plan28, plan25]);
  report.same('28 first', [asked.isQuestion, show([], asked.plan, '2026-12-21')[0], show([], asked.plan, '2026-12-28')[0]], [true, '2026-12-01 2026-12-27', '2026-12-28 2027-01-27']);
  const chosen = settle([plan28, plan25], plan25);
  report.same('25 selected', [chosen.isQuestion, show([], chosen.plan, '2026-12-21')[0], show([], chosen.plan, '2026-12-25')[0]], [false, '2026-12-01 2026-12-24', '2026-12-25 2027-01-24']);
  report.same('same day', settle([plan25, from1to(25)]).isQuestion, false);
  report.same('same day, other date of the change', settle([plan25, from1to(25, '2026-12-23')]).isQuestion, false);
}
{
  const home = newLimit(emptyPlan, 'home', 500, '2026-12-21');
  report.same('offline limit', show([home], plan25, '2026-12-21'), ['2026-12-01 2026-12-24', { home: 500 }]);
  const ready = newLimit(emptyPlan, 'food', 1500, '2026-12-21', true);
  report.same('prepared limit', show([ready], plan25, '2026-12-25'), ['2026-12-25 2027-01-24', { food: 1500 }]);
  const again = newLimit(plan25, 'food', 1800, '2026-12-21', true);
  const back = changeStartDay(plan25, 1, '2026-12-22');
  report.same('back to 1', [back.changes, show([again], back, '2026-12-22'), show([again], back, '2027-01-02')], [[], ['2026-12-01 2026-12-31', {}], ['2027-01-01 2027-01-31', { food: 1800 }]]);
  const other = newLimit(back, 'food', 1900, '2026-12-22', true);
  report.same('no collision of ids', idOf(ready) === idOf(other), false);
}
{
  const food = newLimit(emptyPlan, 'food', 2500, '2026-12-26');
  const ready = newLimit(emptyPlan, 'fun', 700, '2026-12-26', true);
  const plan = from1to(25, '2026-12-26');
  const limits = [food, ready];
  report.same('split, first', show(limits, plan, '2026-12-02'), ['2026-12-01 2026-12-24', { food: 2500 }]);
  report.same('split, second', show(limits, plan, '2026-12-26'), ['2026-12-25 2027-01-24', { food: 2500 }]);
  report.same('split, prepared', show(limits, plan, '2027-01-25'), ['2027-01-25 2027-02-24', { fun: 700 }]);
  const own = { ...newLimit(plan, 'food', 2000, '2026-12-26') };
  report.same('split, own limit in the second', [show([...limits, own], plan, '2026-12-26')[1], show([...limits, own], plan, '2026-12-02')[1]], [{ food: 2000 }, { food: 2500 }]);
}
{
  const plan = changeStartDay({ changes: [{ startDay: 25, from: '2026-09-25', transitionStart: '2026-09-01' }], steps: [] }, 1, '2026-12-21');
  report.same('25 to 1', [show([], plan, '2026-11-26')[0], show([], plan, '2026-12-21')[0]], ['2026-11-25 2026-11-30', '2026-12-01 2026-12-31']);
}
{
  const lost = newLimit(plan25, 'fun', 800, '2026-12-21', true);
  const winner = newLimit(plan28, 'fun', 1000, '2026-12-21', true);
  const { plan } = settle([plan28, plan25]);
  const period = periodAt('2026-12-28', plan.changes);
  report.same('limit of the version that lost', startOf(lost, plan), '2026-12-28');
  const both = limitsIn([winner, lost], plan, period);
  report.same('two limits in one period', [amounts(both), both.marks], [{ fun: 1000 }, ['fun']]);
  const equal = limitsIn([winner, { ...lost, amount: 1000 }], plan, period);
  report.same('two equal limits in one period', equal.marks, []);
  report.same('limit without a deletion', amounts(limitsIn([lost], plan, period)), { fun: 800 });
}

function randomRuns(count, use, isCounted) {
  let bad = 0;
  let changes = 0;
  let splits = 0;
  let limitsMade = 0;
  const check = (name, isGood) => {
    if (!isGood) bad += 1;
    if (isCounted) report.same(name, isGood, true);
  };
  for (let seed = 1; seed <= count; seed += 1) {
    const random = createRandom(seed);
    let plan = emptyPlan;
    let today = addDays('2026-01-01', random.below(400));
    let limits = [];
    for (let step = 0; step < 12; step += 1) {
      const current = periodAt(today, plan.changes);
      const next = periodAfter(current, plan.changes);
      for (const isNext of [false, true]) {
        const limit = newLimit(plan, 'food', 100 + limitsMade, today, isNext);
        const period = isNext ? next : current;
        if (random.chance(0.6) && !limits.some((one) => startOf(one, plan, use) === period.start)) {
          limits.push(limit);
          limitsMade += 1;
          check('a new limit is in its period', startOf(limit, plan, use) === period.start);
        }
      }
      const before = limits.map((limit) => startOf(limit, plan, use));
      const changed = changeStartDay(plan, 1 + random.below(31), today);
      if (changed !== plan) {
        changes += 1;
        const isSplit = Boolean(changed.steps.at(-1).split);
        splits += Number(isSplit);
        const newCurrent = periodAt(today, changed.changes);
        const newNext = periodAfter(newCurrent, changed.changes);
        limits.forEach((limit, i) => {
          const now = startOf(limit, changed, use);
          if (before[i] === next.start) check('a prepared limit stays the next one', now === newNext.start);
          else check('an earlier or current limit keeps its first day', now === before[i]);
        });
        const starts = limits.map((limit) => startOf(limit, changed, use));
        check('no two limits come together on one phone', new Set(starts).size === starts.length);
        plan = changed;
      }
      check('no gap in the periods', periodAt(addDays(today, 1), plan.changes).start <= addDays(today, 1));
      today = addDays(today, random.below(45));
    }
    void limits;
    limits = [];
  }
  return { bad, changes, splits, limitsMade };
}
const good = randomRuns(5000, 'steps', true);
console.log(`random: 5000 runs, ${good.changes} changes of the start day, ${good.splits} with a start day that is past, ${good.limitsMade} limits`);
report.end({ 'the limit goes to the period with its first day': randomRuns(500, 'day', false).bad });
