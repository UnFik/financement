import { randomUUID } from 'node:crypto';
import { copyLimits, deleteLimit, saveLimit } from '@/data/budgets/limits';
import { openPeriods } from '@/data/budgets/budgetState';
import { saveMove } from '@/data/budgets/moves';
import { readPlan } from '@/data/budgets/rows';
import { saveStartDay } from '@/data/budgets/startDay';
import { changeRecord } from '@/data/records/recordRepository';
import { deleteRefund, restoreRefund, saveRefund } from '@/data/records/refunds';
import { deleteRecord, removeExpiredRecords } from '@/data/records/trash';
import { rupiah } from '@/domain/money';
import { lostAnswer } from '@/test/sync/network';
import { mustSync, readData, startTeam, type Phone } from '@/test/sync/phones';
import { getSyncStatus } from './status';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const SEND = 'POST /v1/copy/changes';
const team = startTeam();

const budgetTables = ['limits', 'limit_moves', 'start_day', 'refunds', 'budget_warnings'];

async function readBudgets({ context }: Phone) {
  const tables = await Promise.all(
    budgetTables.map((table) => context.database.all(`SELECT * FROM ${table} ORDER BY id`)),
  );
  return Object.fromEntries(budgetTables.map((table, index) => [table, tables[index]]));
}

const queued = ({ context }: Phone) =>
  context.database.all<{ type: string; item_id: string }>(
    `SELECT type, item_id FROM sync_outbox
     WHERE type IN ('limit', 'move', 'start_day', 'refund', 'warning') ORDER BY type, item_id`,
  );

async function setUp() {
  const { first, second } = await team.pair();
  const wallet = await first.addWallet('Tunai', 5_000_000);
  const food = first.fixtures.category('food');
  const fun = first.fixtures.category('entertainment');
  const today = first.fixtures.expense({ id: randomUUID(), walletId: wallet }).date;
  await mustSync(first, second);
  return { first, second, wallet, food, fun, today };
}

async function writeEachType({
  first,
  wallet,
  food,
  fun,
  today,
}: Awaited<ReturnType<typeof setUp>>) {
  const { context } = first;
  const periodStart = `${today.slice(0, 7)}-01` as typeof today;
  const limit = (categoryId: string, whole: number) =>
    saveLimit(context, { categoryId, periodStart, amount: rupiah(whole) });
  await limit(food, 100_000);
  await limit(fun, 500_000);
  const expense = await first.spend(wallet, 'Bakso', 120_000, { categoryId: food });
  await saveMove(context, {
    targetCategoryId: food,
    sourceCategoryId: fun,
    amount: rupiah(20_000),
  });
  await saveStartDay(context, 25);
  const refund = randomUUID();
  await saveRefund(context, {
    id: refund,
    expenseId: expense,
    categoryId: null,
    amount: rupiah(10_000),
    date: today,
  });
  return { periodStart, expense, refund };
}

it('SINK-4: puts each budget write in the queue and gives it to the other phone', async () => {
  const phones = await setUp();
  const { first, second } = phones;
  await writeEachType(phones);

  const types = (await queued(first)).map(({ type }) => type);
  expect([...new Set(types)]).toEqual(['limit', 'move', 'refund', 'start_day', 'warning']);
  expect((await getSyncStatus(first.context)).isWarningUnsent).toBe(true);
  await mustSync(first, second);

  expect(await first.unsent()).toBe(0);
  expect((await getSyncStatus(first.context)).isWarningUnsent).toBe(false);
  expect([await first.problems(), await second.problems()]).toEqual([[], []]);
  expect(await second.count('sync_inbox')).toBe(0);
  expect(await readBudgets(second)).toEqual(await readBudgets(first));
  expect(await readData(second)).toEqual(await readData(first));
  expect(await queued(second)).toEqual([]);
});

it('SINK-4: gives a later change and a deletion of each type to the other phone', async () => {
  const phones = await setUp();
  const { first, second, fun } = phones;
  const { expense, refund } = await writeEachType(phones);
  await mustSync(first, second);
  const plan = await readPlan(first.context.database);
  const { current } = openPeriods(plan, phones.today);

  await deleteRefund(first.context, refund);
  await changeRecord(
    first.context,
    first.fixtures.expense({
      id: expense,
      walletId: phones.wallet,
      name: 'Bakso',
      amount: rupiah(115_000),
      categoryId: phones.food,
    }),
  );
  await restoreRefund(first.context, refund);
  await deleteLimit(first.context, { categoryId: fun, periodStart: current.start });
  await mustSync(first, second);

  expect([await first.problems(), await second.problems()]).toEqual([[], []]);
  expect(await readBudgets(second)).toEqual(await readBudgets(first));
  expect(await readData(second)).toEqual(await readData(first));
});

it('SINK-1: a failed write leaves no row and nothing in the queue', async () => {
  const phones = await setUp();
  const { first, food, today } = phones;
  const { database } = first.context;
  await database.write((sql) =>
    sql.run(`CREATE TRIGGER no_queue BEFORE INSERT ON sync_outbox
      BEGIN SELECT RAISE (ABORT, 'no space'); END`),
  );
  const periodStart = `${today.slice(0, 7)}-01` as typeof today;

  await expect(
    saveLimit(first.context, { categoryId: food, periodStart, amount: rupiah(100_000) }),
  ).rejects.toThrow();
  await expect(saveStartDay(first.context, 25)).rejects.toThrow();

  for (const table of budgetTables) expect(await first.count(table)).toBe(0);
  expect(await first.count("change_log WHERE entity IN ('limit', 'start_day')")).toBe(0);
  await database.write((sql) => sql.run('DROP TRIGGER no_queue'));
});

it('SINK-4: a repeated send makes one item on the server', async () => {
  const phones = await setUp();
  const { first, second } = phones;
  await writeEachType(phones);
  const count = async () =>
    (await team.server.read<{ total: number }>('SELECT count(*) AS total FROM changes'))[0]!.total;
  const before = await count();
  const items = (await queued(first)).length;
  team.network.on(SEND, lostAnswer);

  expect((await first.sync()).code).toBe('failed');
  await mustSync(first, second);

  const sent = (await count()) - before;
  const all = await first.count("sync_sent WHERE type <> 'note'");
  expect(sent).toBeLessThanOrEqual(all!);
  expect(
    await first.count(
      `(SELECT type, item_id FROM sync_sent WHERE type IN ('limit', 'move', 'start_day', 'refund',
         'warning') GROUP BY type, item_id HAVING count(*) = 1)`,
    ),
  ).toBe(items);
  expect(await readBudgets(second)).toEqual(await readBudgets(first));
});

it('SINK-4: removes an expired refund and its expense on the two phones', async () => {
  const phones = await setUp();
  const { first, second } = phones;
  const { expense, refund } = await writeEachType(phones);
  await mustSync(first, second);
  await deleteRefund(first.context, refund);
  await deleteRecord(first.context, expense);
  await mustSync(first, second);

  first.context.setNow(new Date(first.context.now() + 40 * 24 * 60 * 60 * 1000).toISOString());
  await removeExpiredRecords(first.context);
  expect(await queued(first)).toEqual([]);
  await mustSync(first, second);

  expect([await first.count('refunds'), await second.count('refunds')]).toEqual([0, 0]);
  expect(await second.count(`records WHERE id = '${expense}'`)).toBe(0);
  expect([await first.problems(), await second.problems()]).toEqual([[], []]);
});

it('SINK-1: puts nothing of the budgets in the queue without a limit', async () => {
  const { first, second, wallet, fun, today } = await setUp();
  await first.spend(wallet, 'Kopi', 20_000);
  await copyLimits(first.context, `${today.slice(0, 7)}-01` as typeof today);
  await deleteLimit(first.context, {
    categoryId: fun,
    periodStart: `${today.slice(0, 7)}-01` as typeof today,
  });

  expect(await queued(first)).toEqual([]);
  await mustSync(first, second);
  for (const table of budgetTables) expect(await second.count(table)).toBe(0);
});
