import { randomUUID } from 'node:crypto';
import { changeBillDue, skipBillDue, stopBill } from '@/data/bills/bills';
import { saveLimit } from '@/data/budgets/limits';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { builtInIcons } from '@/data/categories/builtInCategories';
import * as crypto from '@/data/crypto/content';
import { confirmRoutinePeriod } from '@/data/routines/confirm';
import { saveRoutine, skipRoutinePeriod, stopRoutine } from '@/data/routines/routines';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  addBill,
  billIds,
  categoryIds,
  electricity,
  internet,
  motor,
  pay,
  readBillData,
  setDay,
} from '@/test/sync/bills';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const may = '2031-05' as MonthKey;
const water = 'b1000000-0000-4000-8000-000000000008';
const saving = 'b1000000-0000-4000-8000-000000000009';
const names = [
  ...['Listrik', 'Internet Contoh Kenanga', 'Cicilan Contoh Melati', 'Air Contoh Cempaka'],
  ...['Gaji Contoh Anggrek', 'Nabung Contoh Teratai', 'Dompet Contoh', 'Celengan Contoh'],
];
const rupiahAmounts = [
  ...[485_000, 317_431, 623_457, 300_219, 187_643, 201_357, 376_543],
  ...[5_432_109, 765_431, 2_345_671],
];
const dates = [...['2026-12-19', may, '2031-06', '2031-05-01'], ...['2031-05-26', '2031-05-27']];
const typeNames = [
  ...['"bill"', '"due"', '"payment"', '"routine"', '"routine_period"'],
  ...['bill_id', 'due_key', 'is_skipped', 'record_id', 'routine_id', 'period_key'],
  ...['stopped_from', 'stopped_on', 'adds_to_limit', 'made_category', 'is_changing'],
  ...['time_zone', 'to_wallet_id'],
];
const billTables = ['bills', 'bill_dues', 'bill_payments', 'routines', 'routine_periods'];

async function makeBills(phone: Phone) {
  const { context, fixtures } = phone;
  const openingDate = parseLocalDate('2026-10-01');
  setDay('2026-12-01', phone);
  const wallet = await phone.addWallet('Dompet Contoh', 20_000_000, { type: 'bank', openingDate });
  const jar = await phone.addWallet('Celengan Contoh', 1_000_000, { openingDate });
  await addBill(phone, electricity);
  setDay('2026-12-19', phone);
  await pay(phone, wallet, { recordId: randomUUID() });

  setDay('2031-05-01', phone);
  await addBill(phone, { ...internet, name: names[1]!, amount: rupiah(317_431) });
  await addBill(phone, { ...motor, name: names[2]!, amount: rupiah(623_457) });
  await addBill(phone, {
    ...electricity,
    id: water,
    name: names[3]!,
    isChanging: true,
    amount: rupiah(187_643),
    budget: { type: 'existing', categoryId: fixtures.category('food') },
    schedule: { kind: 'monthly', day: 20 },
  });
  await saveRoutine(context, {
    id: billIds.salary,
    type: 'income',
    name: names[4]!,
    amount: rupiah(5_432_109),
    day: 26,
    categoryId: fixtures.category('salary'),
    walletId: wallet,
    toWalletId: null,
  });
  await saveRoutine(context, {
    id: saving,
    type: 'transfer',
    name: names[5]!,
    amount: rupiah(765_431),
    day: 26,
    categoryId: null,
    walletId: wallet,
    toWalletId: jar,
  });
  await saveLimit(context, {
    categoryId: fixtures.category('transport'),
    periodStart: (await getPeriodBudgets(context)).current.start,
    amount: rupiah(2_345_671),
  });
  const due = { key: may, recordId: randomUUID() };
  await pay(phone, wallet, { ...due, billId: billIds.motor, amount: rupiah(300_219) });
  await pay(phone, wallet, {
    key: may,
    billId: water,
    recordId: randomUUID(),
    amount: rupiah(187_643),
    total: rupiah(201_357),
  });
  await changeBillDue(
    context,
    {
      billId: billIds.internet,
      key: may,
      name: names[1]!,
      date: parseLocalDate('2031-05-27'),
      amount: rupiah(376_543),
      budget: { type: 'existing', categoryId: categoryIds.internet },
      addsToLimit: false,
      reminder: 1,
    },
    builtInIcons,
  );
  await skipBillDue(context, { billId: billIds.electricity, key: may });
  await stopBill(context, billIds.electricity);
  setDay('2031-05-26', phone);
  const period = { routineId: billIds.salary, key: may };
  await confirmRoutinePeriod(context, { ...period, amount: rupiah(5_432_109) });
  await skipRoutinePeriod(context, { routineId: saving, key: may });
  await stopRoutine(context, saving);
}

const rowsOf = async ({ context }: Phone, table: string) =>
  context.database.all<{ id: string }>(`SELECT * FROM ${table} ORDER BY id`);

async function secretsOf(phone: Phone) {
  const tables = [...billTables, 'records', 'wallets'];
  const rows = (await Promise.all(tables.map((table) => rowsOf(phone, table)))).flat();
  return [
    ...new Set([
      ...names,
      ...rupiahAmounts.flatMap((whole) => [String(whole), String(rupiah(whole).amount)]),
      ...dates,
      ...rows.map(({ id }) => id),
    ]),
  ];
}

it('SINK-14 PRIV-1: finds no bill data in the open database and the log of the server', async () => {
  const { first, second, credentials } = await team.pair();
  await makeBills(first);
  setDay('2031-05-26', second);
  const packed = jest.spyOn(crypto, 'packContent');
  await mustSync(first, second, first);

  for (const table of billTables) {
    const rows = await rowsOf(first, table);
    expect([table, rows.length > 0]).toEqual([table, true]);
  }
  expect(await readBillData(second)).toEqual(await readBillData(first));
  const formats = await team.server.read<{ format: string; total: number }>(
    'SELECT hex(substr(header, 5, 2)) AS format, count(*) AS total FROM changes GROUP BY 1 ORDER BY 1',
  );
  expect(formats.map(({ format }) => format)).toEqual(['0001', '0002', '0003']);
  expect(formats.at(-1)!.total).toBeGreaterThanOrEqual(10);
  expect(String(team.server.readFiles().at(-1))).toContain('"msg":"request"');
  await team.server.makeBackup();

  const secrets = [...(await secretsOf(first)), ...typeNames];
  const content = packed.mock.calls.map(([sent]) => JSON.stringify(sent)).join('\n');
  const present = [credentials.email];
  const control = await team.server.search(present, secrets, content);
  expect(control).toContain('--- FAIL: TestSearchOfALocalServer');
  const missed = secrets.filter(
    (text) => !control.includes(`the file control.log has ${JSON.stringify(text)}`),
  );
  expect(missed).toEqual([]);

  const output = await team.server.search(present, secrets);
  expect(output).toContain('--- PASS: TestSearchOfALocalServer');
}, 180_000);
