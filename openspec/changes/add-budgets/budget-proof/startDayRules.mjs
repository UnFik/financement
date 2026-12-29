import { createHash } from 'node:crypto';
import { load } from './product.mjs';

const { periodAfter, periodAt, previewStartDay } = await load('domain/period');

export const emptyPlan = { changes: [], steps: [] };
export { periodAfter, periodAt };

export function changeStartDay(plan, startDay, today) {
  const preview = previewStartDay(plan.changes, startDay, today);
  if (!preview) return plan;
  const before = periodAt(today, plan.changes);
  const after = periodAt(today, preview.history);
  const step = {
    start_day: startDay,
    next_from: periodAfter(before, plan.changes).start,
    next_to: periodAfter(after, preview.history).start,
    ...(after.start === before.start ? {} : { split: { first: before.start, second: after.start } }),
  };
  const last = plan.steps.at(-1)?.tag ?? '';
  const tag = createHash('sha256').update(JSON.stringify([last, step])).digest('hex').slice(0, 16);
  return { changes: preview.history, steps: [...plan.steps, { tag, ...step }] };
}

export const tagOf = (plan) => plan.steps.at(-1)?.tag ?? '';

export function newLimit(plan, category, amount, today, isNext = false) {
  const current = periodAt(today, plan.changes);
  const start = isNext ? periodAfter(current, plan.changes).start : current.start;
  return { category, amount, period_start: start, made_in: current.start, tag: tagOf(plan) };
}

export const idOf = ({ category, period_start: start, tag }) => `${category}|${start}|${tag}`;

export function startOf(limit, { changes, steps }, use = 'steps') {
  const { period_start: start, made_in: madeIn, tag } = limit;
  if (use === 'day') return periodAt(start, changes).start;
  const found = steps.findIndex((step) => step.tag === tag);
  if (tag !== '' && found < 0) {
    return (start > madeIn ? periodAfter(periodAt(madeIn, changes), changes) : periodAt(start, changes)).start;
  }
  const key = steps.slice(found + 1).reduce((day, step) => (day === step.next_from ? step.next_to : day), start);
  return periodAt(key, changes).start;
}

export function limitsIn(limits, plan, period, use) {
  const chosen = new Map();
  const marks = [];
  for (const limit of limits) {
    if (startOf(limit, plan, use) !== period.start) continue;
    const first = chosen.get(limit.category);
    if (!first) chosen.set(limit.category, limit);
    else if (first.amount !== limit.amount) marks.push(limit.category);
  }
  const split = plan.steps.findLast((step) => step.split && periodAt(step.split.second, plan.changes).start === period.start);
  if (split) {
    const first = periodAt(split.split.first, plan.changes);
    if (first.start !== period.start) {
      for (const [category, limit] of limitsIn(limits, plan, first, use).chosen) {
        if (!chosen.has(category)) chosen.set(category, { ...limit, isInherited: true });
      }
    }
  }
  return { chosen, marks };
}
