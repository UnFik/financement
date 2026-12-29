import { randomUUID } from 'node:crypto';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { getStartDay, saveStartDay } from '@/data/budgets/startDay';
import { getExpenseRefunds, saveRefund } from '@/data/records/refunds';
import type { LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  answer,
  budgetPair,
  decisionsOf,
  describeOptions,
  limitsOf,
  move,
  setLimit,
  spendIn,
  syncInOrder,
} from '@/test/sync/budgets';
import { mustSync, readData, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const TODAY = '2026-12-21' as LocalDate;
const budgetTables = ['limits', 'limit_moves', 'start_day', 'refunds', 'budget_warnings'];

async function rowsOf({ context }: Phone) {
  const rows = budgetTables.map(async (table) => [
    table,
    await context.database.all(`SELECT * FROM ${table} ORDER BY id`),
  ]);
  return Object.fromEntries(await Promise.all(rows)) as Record<string, unknown[]>;
}

async function stateOf(phone: Phone, expense: string) {
  const { current, next } = await getPeriodBudgets(phone.context);
  const found = await getExpenseRefunds(phone.context, expense);
  return {
    rows: await rowsOf(phone),
    limits: await limitsOf(phone),
    startDay: await getStartDay(phone.context),
    periods: [current, next].map(({ start, end }) => `${start} ${end}`),
    refunds: found!.refunds
      .map(({ amount, isCounted }) => `${amount.amount} ${isCounted ? 'counted' : 'waits'}`)
      .sort(),
    marks: (await decisionsOf(phone))
      .map((question) => `${question.kind} ${describeOptions(phone, question).sort().join(', ')}`)
      .sort(),
    balances: (await readData(phone)).balances,
  };
}

const byEarlyPhone = {
  A: { food: 2_680_000, fun: 820_000, counted: 60_000 },
  B: { food: 2_500_000, fun: 900_000, counted: 70_000 },
};

function kept({
  rows,
  refunds,
  balances,
  limits: _,
  ...state
}: Awaited<ReturnType<typeof stateOf>>) {
  const stored = rows.refunds as Record<string, unknown>[];
  return {
    ...state,
    rows: { ...rows, refunds: stored.map(({ is_counted: _, ...refund }) => refund) },
    refunds: refunds.map((text) => text.split(' ')[0]),
    wallets: Object.keys(balances),
    waiting: refunds.filter((text) => text.endsWith('waits')).length,
  };
}

const changesOnServer = async () =>
  (await team.server.read<{ total: number }>('SELECT count(*) AS total FROM changes'))[0]!.total;

async function refund(phone: Phone, expenseId: string, value: number) {
  const values = { id: randomUUID(), expenseId, categoryId: null, date: TODAY };
  await saveRefund(phone.context, { ...values, amount: rupiah(value) });
}

async function changesAfterABackup() {
  const { first, second, wallet } = await budgetPair(team);
  for (const phone of [first, second]) phone.context.setNow(`${TODAY}T10:00:00+07:00`);
  const expense = await spendIn(first, wallet, 'shop', 100_000);
  await mustSync(first, second);
  await team.server.makeBackup();
  const atBackup = { changes: await changesOnServer(), rows: await rowsOf(first) };

  await saveStartDay(first.context, 25);
  await move(first, 'fun');
  await setLimit(second, 'fun', 900_000);
  await refund(first, expense, 60_000);
  await refund(second, expense, 70_000);
  await spendIn(second, wallet, 'travel', 1_000_000);
  await syncInOrder(second, first);
  await mustSync(second);
  await setLimit(first, 'travel', 1_500_000);
  await mustSync(first);

  return { first, second, expense, atBackup };
}

it.each(['A', 'B'] as const)(
  'SINK-21: keeps the budgets of two phones after a restore, with HP %s first',
  async (early) => {
    const { first, second, expense, atBackup } = await changesAfterABackup();
    const before = await stateOf(first, expense);
    expect(before.startDay).toBe(25);
    expect(before.refunds).toHaveLength(2);
    expect(before.refunds.filter((text) => text.endsWith('waits'))).toHaveLength(1);
    expect(before.marks).toEqual(['move keep fun 900000, move fun', 'refunds ']);
    expect(before.rows.limit_moves).toHaveLength(1);
    expect(before.rows.budget_warnings!.length).toBeGreaterThan(
      atBackup.rows.budget_warnings!.length,
    );
    expect((await limitsOf(second)).travel).toBe(1_200_000);

    await team.server.restore();
    expect(await changesOnServer()).toBe(atBackup.changes);
    const order = early === 'A' ? [first, second] : [second, first];
    await mustSync(...order, ...order);

    const after = await stateOf(first, expense);
    expect(await stateOf(second, expense)).toEqual(after);
    expect(kept(after)).toEqual(kept(before));
    const { food, fun, counted } = byEarlyPhone[early];
    expect(after.limits).toEqual({ food, fun, travel: 1_500_000, shop: 1_800_000 });
    expect(after.refunds).toContain(`${rupiah(counted).amount} counted`);
    for (const phone of [first, second]) {
      expect(await phone.unsent()).toBe(0);
      expect(await phone.problems()).toEqual([]);
      expect(await phone.count('sync_inbox')).toBe(0);
    }
    expect(await answer(second, 'move')).toMatchObject({ result: 'saved' });
    await mustSync(second, first);
    const answered = await stateOf(first, expense);
    expect(await stateOf(second, expense)).toEqual(answered);
    expect(answered.marks).toEqual(['refunds ']);
  },
  60_000,
);
