import { randomUUID } from 'node:crypto';
import { saveBill, changeBillDue, skipBillDue, stopBill, type NewBill } from '@/data/bills/bills';
import { paymentId } from '@/data/bills/ids';
import { payBillDue } from '@/data/bills/payments';
import { archiveEndedBudgets } from '@/data/bills/archive';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { deleteRecord, removeExpiredRecords } from '@/data/records/trash';
import { confirmRoutinePeriod } from '@/data/routines/confirm';
import { saveRoutine, skipRoutinePeriod, stopRoutine } from '@/data/routines/routines';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { lostAnswer } from '@/test/sync/network';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const SEND = 'POST /v1/copy/changes';
const billTypes = `('bill', 'due', 'payment', 'routine', 'routine_period')`;
const billTables = ['bills', 'bill_dues', 'bill_payments', 'routines', 'routine_periods'];
const team = startTeam();

const ids = {
  bill: randomUUID(),
  routine: randomUUID(),
  record: randomUUID(),
  category: randomUUID(),
};

const electricity: NewBill = {
  id: ids.bill,
  name: 'Listrik',
  isChanging: false,
  amount: rupiah(485_000),
  budget: { type: 'new', categoryId: ids.category },
  addsToLimit: false,
  reminder: 1,
  schedule: { kind: 'monthly', day: 19 },
  payments: null,
};

async function setUp() {
  const { first, second } = await team.pair();
  first.context.setNow('2026-10-01');
  const openingDate = parseLocalDate('2026-10-01');
  const wallet = await first.addWallet('Tunai', 5_000_000, { openingDate });
  await mustSync(first);
  return { first, second, wallet };
}

const salaryOf = ({ fixtures }: Phone, wallet: string) => ({
  id: ids.routine,
  type: 'income' as const,
  name: 'Gaji',
  amount: rupiah(5_000_000),
  day: 25,
  categoryId: fixtures.category('salary'),
  walletId: wallet,
  toWalletId: null,
});

async function writeEachType(phone: Phone, wallet: string) {
  const { context } = phone;
  await saveBill(context, electricity, builtInIcons);
  await saveRoutine(context, salaryOf(phone, wallet));
  context.setNow('2026-12-26');
  await payBillDue(context, {
    billId: ids.bill,
    key: '2026-10',
    recordId: ids.record,
    walletId: wallet,
    cardWalletId: null,
    amount: rupiah(485_000),
    total: null,
  });
  await skipBillDue(context, { billId: ids.bill, key: '2026-11' });
  await changeBillDue(
    context,
    {
      billId: ids.bill,
      key: '2026-12',
      name: 'Listrik',
      date: parseLocalDate('2026-12-20'),
      amount: rupiah(500_000),
      budget: { type: 'existing', categoryId: ids.category },
      addsToLimit: false,
      reminder: 1,
    },
    builtInIcons,
  );
  await stopBill(context, ids.bill);
  await confirmRoutinePeriod(context, {
    routineId: ids.routine,
    key: '2026-10',
    amount: rupiah(5_000_000),
  });
  await skipRoutinePeriod(context, { routineId: ids.routine, key: '2026-11' });
  await stopRoutine(context, ids.routine);
}

const queued = ({ context }: Phone) =>
  context.database.all<{ type: string }>(
    `SELECT type FROM sync_outbox WHERE type IN ${billTypes} ORDER BY type`,
  );

const sentNumbers = ({ context }: Phone) =>
  context.database.all<{ type: string; item_id: string; number: number }>(
    'SELECT type, item_id, number FROM sync_sent ORDER BY number',
  );

const serverCount = async () =>
  (await team.server.read<{ total: number }>('SELECT count(*) AS total FROM changes'))[0]!.total;

it('SINK-4: puts each write of a bill in the queue and sends a payment before its record', async () => {
  const { first, wallet } = await setUp();
  const before = (await sentNumbers(first)).length;
  await writeEachType(first, wallet);

  expect((await queued(first)).map(({ type }) => type)).toEqual([
    'bill',
    'due',
    'due',
    'payment',
    'routine',
    'routine_period',
  ]);
  await mustSync(first);

  expect(await first.unsent()).toBe(0);
  expect(await first.problems()).toEqual([]);
  const sent = (await sentNumbers(first)).slice(before);
  const order = sent
    .map(({ type }) => type)
    .filter((type) => ['bill', 'due', 'payment', 'record'].includes(type));
  expect(order).toEqual(['bill', 'due', 'due', 'payment', 'record', 'record']);
});

it('SINK-1: a failed write of a bill leaves no row and nothing in the queue', async () => {
  const { first, wallet } = await setUp();
  const { database } = first.context;
  await database.write((sql) =>
    sql.run(`CREATE TRIGGER no_queue BEFORE INSERT ON sync_outbox
      WHEN new.type IN ${billTypes} BEGIN SELECT RAISE (ABORT, 'no space'); END`),
  );

  await expect(saveBill(first.context, electricity, builtInIcons)).rejects.toThrow();
  await expect(saveRoutine(first.context, salaryOf(first, wallet))).rejects.toThrow();

  for (const table of billTables) expect(await first.count(table)).toBe(0);
  expect(await first.count(`change_log WHERE entity IN ${billTypes}`)).toBe(0);
  expect(await first.count(`categories WHERE id = '${ids.category}'`)).toBe(0);
  await database.write((sql) => sql.run('DROP TRIGGER no_queue'));
});

it('SINK-4: a repeated send of the bills makes one item on the server', async () => {
  const { first, wallet } = await setUp();
  await writeEachType(first, wallet);
  const before = await serverCount();
  const sentBefore = await first.count('sync_sent');
  team.network.on(SEND, lostAnswer);

  expect((await first.sync()).code).toBe('failed');
  await mustSync(first);

  expect((await serverCount()) - before).toBe((await first.count('sync_sent'))! - sentBefore!);
  expect(
    await first.count(
      `(SELECT type, item_id FROM sync_sent WHERE type IN ${billTypes}
         GROUP BY type, item_id HAVING count(*) = 1)`,
    ),
  ).toBe(6);
});

it('SINK-4: sends the removal of the link before the removal of an expired payment', async () => {
  const { first, wallet } = await setUp();
  await writeEachType(first, wallet);
  await mustSync(first);
  await deleteRecord(first.context, ids.record);
  await mustSync(first);
  const before = (await sentNumbers(first)).length;

  first.context.setNow('2027-02-10');
  await removeExpiredRecords(first.context);
  await mustSync(first);

  const removed = (await sentNumbers(first))
    .slice(before)
    .filter(({ item_id: id }) => id === ids.record || id === paymentId(ids.record));
  expect(removed.map(({ type }) => type)).toEqual(['payment', 'record']);
  expect(await first.count('bill_payments')).toBe(0);
  expect(await first.problems()).toEqual([]);
});

it('SINK-1: puts nothing of the bills in the queue on a phone without a bill', async () => {
  const { first, wallet } = await setUp();
  first.context.setNow('2026-12-26');
  await first.spend(wallet, 'Kopi', 20_000);
  await archiveEndedBudgets(first.context);

  expect(await queued(first)).toEqual([]);
  await mustSync(first);
  expect(await first.count(`sync_sent WHERE type IN ${billTypes}`)).toBe(0);
});
