import { randomUUID } from 'node:crypto';
import { copyLimits, saveLimit } from '@/data/budgets/limits';
import { saveMove } from '@/data/budgets/moves';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { saveStartDay } from '@/data/budgets/startDay';
import { addCategory } from '@/data/categories/categoryRepository';
import * as crypto from '@/data/crypto/content';
import { saveRefund } from '@/data/records/refunds';
import { saveRecord } from '@/data/records/recordRepository';
import type { LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { testNames } from './testNames';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const TODAY = '2031-05-20' as LocalDate;
const budgetTables = ['limits', 'limit_moves', 'start_day', 'refunds', 'budget_warnings'];
const typeNames = [
  ...['"limit"', '"move"', 'start_day', 'refund', 'warning'],
  ...['period_start', 'source_id', 'target_id', 'transition_start', 'expense_id', 'limit_id'],
  'threshold',
];

async function makeBudgets(phone: Phone) {
  const { context, fixtures } = phone;
  context.setNow(`${TODAY}T10:00:00+07:00`);
  const wallet = await phone.addWallet('Dompet Contoh', 20_000_000);
  const own = context.newId();
  const category = { id: own, type: 'expense', name: 'Contoh Rahasia', icon: 'gift' } as const;
  await addCategory(context, category, testNames);
  const food = fixtures.category('food');
  const { current } = await getPeriodBudgets(context);
  for (const [categoryId, whole] of [
    [own, 1_234_567],
    [food, 2_000_000],
  ] as const) {
    await saveLimit(context, { categoryId, periodStart: current.start, amount: rupiah(whole) });
  }
  const expense = randomUUID();
  const values = {
    id: expense,
    walletId: wallet,
    name: 'Belanja Melati',
    categoryId: own,
    date: TODAY,
  };
  const bought = fixtures.expense({ ...values, amount: rupiah(1_048_573) });
  const { warnings } = await saveRecord(context, bought);
  expect(warnings).toHaveLength(1);
  await phone.spend(wallet, 'Makan Cempaka', 2_143_219, { categoryId: food, date: TODAY });
  const { isMoved } = await saveMove(context, {
    sourceCategoryId: own,
    targetCategoryId: food,
    amount: rupiah(143_219),
  });
  expect(isMoved).toBe(true);
  const refund = randomUUID();
  const amount = rupiah(76_543);
  await saveRefund(context, {
    id: refund,
    expenseId: expense,
    categoryId: null,
    amount,
    date: TODAY,
  });
  await saveStartDay(context, 17);
  const { next } = await getPeriodBudgets(context);
  context.setNow(`${next.start}T10:00:00+07:00`);
  await copyLimits(context, next.start);
  return { ids: [own, expense, refund], day: next.start };
}

const rowsOf = ({ context }: Phone, table: string) =>
  context.database.all<Record<string, unknown>>(`SELECT * FROM ${table} ORDER BY id`);

async function secretsOf(phone: Phone, ids: readonly string[]) {
  const rows = (await Promise.all(budgetTables.map((table) => rowsOf(phone, table)))).flat();
  const stored = JSON.stringify(rows).replaceAll('\\', '');
  const amounts = rows.flatMap(({ amount }) => (typeof amount === 'number' ? [amount] : []));
  const found = (pattern: RegExp) => stored.match(pattern) ?? [];
  return [
    ...new Set([
      ...['Contoh Rahasia', 'Belanja Melati', 'Makan Cempaka', 'Dompet Contoh'],
      ...['1234567', '123456700', '1048573', '2143219', '143219', '76543'],
      ...amounts.map(String),
      ...found(/\d{4}-\d{2}-\d{2}/g),
      ...ids,
      ...rows.map(({ id }) => String(id)),
    ]),
  ];
}

it('SINK-14 PRIV-1: finds no budget data in the open database and the log of the server', async () => {
  const { first, second, credentials } = await team.pair();
  const { ids, day } = await makeBudgets(first);
  second.context.setNow(`${day}T10:00:00+07:00`);
  const packed = jest.spyOn(crypto, 'packContent');
  await mustSync(first, second, first);

  for (const table of budgetTables) {
    const rows = await rowsOf(first, table);
    expect([table, rows.length > 0]).toEqual([table, true]);
    expect(await rowsOf(second, table)).toEqual(rows);
  }
  const locked = await team.server.read<{ total: number }>(
    "SELECT count(*) AS total FROM changes WHERE instr(header, x'464E43480002') = 1",
  );
  expect(locked[0]!.total).toBeGreaterThanOrEqual(10);
  expect(String(team.server.readFiles().at(-1))).toContain('"msg":"request"');
  await team.server.makeBackup();
  const secrets = await secretsOf(first, ids);
  const content = packed.mock.calls.map(([sent]) => JSON.stringify(sent)).join('\n');
  const present = [credentials.email];

  const output = await team.server.search(present, [...secrets, ...typeNames]);
  expect(output).toContain('--- PASS: TestSearchOfALocalServer');

  const control = await team.server.search(present, [...secrets, ...typeNames], content);
  expect(control).toContain('--- FAIL: TestSearchOfALocalServer');
  const missed = [...secrets, ...typeNames].filter(
    (text) => !control.includes(`the file control.log has ${JSON.stringify(text)}`),
  );
  expect(missed).toEqual([]);
}, 180_000);
