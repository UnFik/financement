import { createHash } from 'node:crypto';
import { load } from './product.mjs';
import { changeStartDay, emptyPlan } from './startDayRules.mjs';

const { comparisonKey } = await load('domain/sync/values');

export function fixedId(name, text) {
  const bytes = createHash('sha256').update(`financement/v2/${name}\0${text}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return bytes.toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}
export const limitId = (category, start, tag) => fixedId('limit', [category, start, tag].join('\n'));
export const moveId = ({ source_id, target_id, amount, bases }) =>
  fixedId('move', comparisonKey('move', { source_id, target_id, amount, bases }));
export const warningId = (limit, threshold) => fixedId('warning', `${limit}\n${threshold}`);
const asSent = ({ startDay, from, transitionStart }) => ({ start_day: startDay, from, transition_start: transitionStart });
export const startDayId = fixedId('start-day', '');

const food = '5c65a6bf-8240-5934-879c-7ddb7f102258';
const fun = 'f9396c57-eb17-5a51-a0b3-0743fd7d9137';
const expense = '1d9112a8-93ce-0915-4428-1358c9a6de13';
const at = 1_798_000_000_000;
const limitOf = (category, amount, more = {}) => ({
  category_id: category, period_start: '2026-12-01', tag: '', made_in: '2026-12-01', amount,
  moves: [], without: [], created_at: at, updated_at: at, deleted_at: null, ...more,
});
const foodId = limitId(food, '2026-12-01', '');
const funId = limitId(fun, '2026-12-01', '');
const base = (typed) => ({ typed, limit: typed, moves: [], is_deleted: false });
const move = {
  source_id: funId, target_id: foodId, amount: 18_000_000,
  bases: { [funId]: base(100_000_000), [foodId]: base(250_000_000) },
  over: [], instead_of: [], turn: 0, is_based_again: false,
  created_at: at + 1, updated_at: at + 1, deleted_at: null,
};
const id = moveId(move);
const over = [{ limit_id: funId, typed: 90_000_000, moves: [], is_deleted: false }];
const plan = changeStartDay(emptyPlan, 25, '2026-12-21');
const refund = {
  expense_id: expense, category_id: null, amount: 1_000_000, local_date: '2026-12-22', time_zone: 'Asia/Jakarta',
  created_at: at + 4, updated_at: at + 4, deleted_at: null, deleted_date: null,
};
const refundId = '7d0c4c52-0b0e-4f0c-9d0e-3a5f5f6f1a01';

export const contents = [
  ['limit', 'limit', foodId, limitOf(food, 250_000_000)],
  ['limit-source', 'limit', funId, limitOf(fun, 100_000_000)],
  ['move', 'move', id, move],
  ['move-selected', 'move', id, { ...move, over, turn: 1, updated_at: at + 2 }],
  ['limit-after-move', 'limit', foodId, limitOf(food, 300_000_000, { moves: [id], updated_at: at + 3 })],
  ['limit-deleted', 'limit', funId, limitOf(fun, 100_000_000, { moves: [id], updated_at: at + 3, deleted_at: at + 3 })],
  ['start-day', 'start_day', startDayId, { ...plan, changes: plan.changes.map(asSent), updated_at: at + 3 }],
  ['refund', 'refund', refundId, refund],
  ['refund-of-a-part', 'refund', '7d0c4c52-0b0e-4f0c-9d0e-3a5f5f6f1a02', { ...refund, category_id: food }],
  ['warning-given', 'warning', warningId(foodId, 80), { limit_id: foodId, threshold: 80, status: 'given', reason: null, created_at: at + 5 }],
  ['warning-not-sent', 'warning', warningId(funId, 80), { limit_id: funId, threshold: 80, status: 'not_sent', reason: 'limit_moved', created_at: at + 5 }],
].map(([name, type, item, values]) => ({
  name, content: { type, id: item, parents: [], seen: [], values, history: [] },
}));
