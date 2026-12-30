import { randomUUID } from 'node:crypto';
import { saveLimit } from '@/data/budgets/limits';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { readPlan } from '@/data/budgets/rows';
import { getStartDay, saveStartDay } from '@/data/budgets/startDay';
import { addCategory } from '@/data/categories/categoryRepository';
import { getExpenseRefunds, saveRefund } from '@/data/records/refunds';
import type { LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { mergeRecords } from './join';
import { testNames } from './testNames';
import { listBudgetQuestions } from './budgetQuestions';
import { takeSyncWarnings } from './syncWarnings';
import {
  answer,
  budgetPair,
  categoryOf,
  limitsOf as limitsOfSides,
  setLimit,
  spendIn,
  type Name,
} from '@/test/sync/budgets';
import { lostAnswer } from '@/test/sync/network';
import { createPhone, mustSync, startSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const whole = (amount: number) => amount / rupiah(1).amount;

async function createSide(name: string, time = '10') {
  const phone = await createPhone(name);
  phone.context.setNow(`2026-12-21T${time}:00:00+07:00`);
  const wallet = await phone.addWallet('Tunai', 5_000_000);
  return { phone, wallet };
}

async function meet(
  onAccount: (phone: Phone, wallet: string) => Promise<unknown>,
  onPhone: (phone: Phone, wallet: string) => Promise<unknown>,
) {
  const account = await createSide('HP A');
  await onAccount(account.phone, account.wallet);
  const credentials = await team.signUp(account.phone);
  const code = await startSync(account.phone);
  await mustSync(account.phone);
  const joining = await createSide('HP B', '11');
  await onPhone(joining.phone, joining.wallet);
  await team.join(joining.phone, credentials, code);
  await mustSync(joining.phone);
  expect(await joining.phone.state()).toBe('join_question');
  return { first: account.phone, second: joining.phone };
}

async function merge(first: Phone, second: Phone) {
  await mergeRecords(second.context);
  await mustSync(second, first, second);
}

async function addOwnCategory(phone: Phone, amount: number) {
  const id = randomUUID();
  const category = { id, type: 'expense', name: 'Kopi kantor', icon: 'coffee' } as const;
  await addCategory(phone.context, category, testNames);
  const { current } = await getPeriodBudgets(phone.context);
  const limit = { categoryId: id, periodStart: current.start, amount: rupiah(amount) };
  await saveLimit(phone.context, limit);
}

async function limitsOf({ context }: Phone) {
  const { budgets } = await getPeriodBudgets(context);
  return budgets
    .map(({ category, use }) => `${category.name ?? category.id} ${whole(use.limit.amount)}`)
    .sort();
}

const limitFor = (phone: Phone, name: Name) =>
  getPeriodBudgets(phone.context).then(({ budgets }) => {
    const found = budgets.find(({ category }) => category.id === categoryOf(phone, name));
    return found && whole(found.use.limit.amount);
  });

const kindsOf = async ({ context }: Phone) =>
  (await listBudgetQuestions(context)).map(({ kind }) => kind);

const startDayOf = ({ context }: Phone) => getStartDay(context);

describe('a join keeps the budgets of the two sides', () => {
  it('SINK-7: keeps the limit of the account with a mark and adds the other limit', async () => {
    const { first, second } = await meet(
      (phone) => setLimit(phone, 'fun', 800_000),
      async (phone) => {
        await setLimit(phone, 'fun', 1_000_000);
        await setLimit(phone, 'food', 300_000);
      },
    );
    await merge(first, second);
    for (const phone of [first, second]) {
      expect(await limitFor(phone, 'fun')).toBe(800_000);
      expect(await limitFor(phone, 'food')).toBe(300_000);
      expect(await kindsOf(phone)).toEqual(['limit']);
    }
    expect(await answer(second, '1000000')).toMatchObject({ result: 'saved' });
    await mustSync(second, first);
    for (const phone of [first, second]) {
      expect(await limitFor(phone, 'fun')).toBe(1_000_000);
      expect(await kindsOf(phone)).toEqual([]);
    }
  });

  it('SINK-7: uses the start day of the account with a mark', async () => {
    const { first, second } = await meet(
      (phone) => saveStartDay(phone.context, 28),
      (phone) => saveStartDay(phone.context, 25),
    );
    await merge(first, second);
    for (const phone of [first, second]) {
      expect((await readPlan(phone.context.database)).changes.at(-1)?.startDay).toBe(28);
      expect(await kindsOf(phone)).toEqual(['start_day']);
    }
    expect(await startDayOf(second)).toEqual(await startDayOf(first));
    await answer(second, 'day 25');
    await mustSync(second, first);
    for (const phone of [first, second]) {
      expect((await readPlan(phone.context.database)).changes.at(-1)?.startDay).toBe(25);
      expect(await kindsOf(phone)).toEqual([]);
    }
  });

  it('SINK-7: keeps the two own categories with the same name and their limits', async () => {
    const { first, second } = await meet(
      (phone) => addOwnCategory(phone, 200_000),
      (phone) => addOwnCategory(phone, 150_000),
    );
    await merge(first, second);
    for (const phone of [first, second]) {
      expect(await limitsOf(phone)).toEqual(['Kopi kantor (2) 150000', 'Kopi kantor 200000']);
      expect(await kindsOf(phone)).toEqual([]);
    }
  });

  it('SINK-7: changes, sends and deletes nothing before the selection', async () => {
    const { first, second } = await meet(
      async (phone) => {
        await setLimit(phone, 'fun', 800_000);
        await saveStartDay(phone.context, 28);
      },
      async (phone) => {
        await setLimit(phone, 'fun', 1_000_000);
        await saveStartDay(phone.context, 25);
      },
    );
    const budgetsOf = async ({ context }: Phone) => [
      await context.database.all('SELECT * FROM limits ORDER BY id'),
      await context.database.all('SELECT * FROM start_day'),
    ];
    const before = [await budgetsOf(first), await budgetsOf(second)];
    await mustSync(second, first, second);
    expect([await budgetsOf(first), await budgetsOf(second)]).toEqual(before);
    expect(await second.count('sync_outbox')).toBe(0);
    expect(takeSyncWarnings(second.context)).toEqual([]);
    expect(await second.count('budget_warnings')).toBe(0);
  });

  it('SINK-7: keeps the refunds of the two sides', async () => {
    const refunded = async (phone: Phone, wallet: string) => {
      const expense = await spendIn(phone, wallet, 'fun', 100_000);
      const date = '2026-12-21' as LocalDate;
      const amount = rupiah(40_000);
      const id = randomUUID();
      await saveRefund(phone.context, { id, expenseId: expense, categoryId: null, amount, date });
    };
    const { first, second } = await meet(refunded, refunded);
    await merge(first, second);
    for (const phone of [first, second]) {
      const rows = await phone.context.database.all<{ id: string }>(
        'SELECT expense_id AS id FROM refunds WHERE is_counted = 1',
      );
      expect(rows).toHaveLength(2);
      for (const { id } of rows) {
        const found = await getExpenseRefunds(phone.context, id);
        expect(found?.refunds).toHaveLength(1);
      }
    }
  });

  it('ANG-8: warns after the first sync when only the two sides pass the threshold', async () => {
    const half = async (phone: Phone, wallet: string) => {
      await setLimit(phone, 'fun', 1_000_000);
      await spendIn(phone, wallet, 'fun', 450_000);
    };
    const { first, second } = await meet(half, half);
    await mergeRecords(second.context);
    expect(takeSyncWarnings(second.context)).toEqual([]);
    await mustSync(second);
    expect(takeSyncWarnings(second.context).map(({ threshold }) => threshold)).toEqual([80]);
    await mustSync(first, second);
    expect(takeSyncWarnings(first.context)).toEqual([]);
    expect(await first.count('budget_warnings')).toBe(1);
  });
});

describe('a start day that a new phone changes before its first sync', () => {
  const inboxOf = (phone: Phone) => phone.count('sync_inbox');

  async function newPhone() {
    const limits = { fun: 900_000, travel: 1_100_000 };
    const { first, credentials, code } = await budgetPair(team, limits);
    const third = await createPhone('HP C');
    third.context.setNow('2026-12-21T11:00:00+07:00');
    await team.join(third, credentials, code);
    return { first, third };
  }

  it.each([
    ['without a connection', () => team.network.goOffline()],
    ['after a stop of the first sync', () => team.network.on('/v1/copy/changes', lostAnswer)],
  ])('SINK-7: holds the received items only until the selection, %s', async (_, stop) => {
    const { first, third } = await newPhone();
    stop();
    expect((await third.sync()).code).toBe('failed');
    await saveStartDay(third.context, 25);
    team.network.goOnline();

    await mustSync(third, third);

    expect(await third.state()).toBe('join_question');
    expect(await inboxOf(third)).toBeGreaterThan(0);
    expect(await limitsOfSides(third)).toEqual({});

    await merge(first, third);

    expect(await inboxOf(third)).toBe(0);
    expect(await inboxOf(first)).toBe(0);
    expect(await startDayOf(third)).toEqual(await startDayOf(first));
  });
});
