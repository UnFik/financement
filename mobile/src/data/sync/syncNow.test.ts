import { addCategory, archiveCategory, listCategories } from '@/data/categories/categoryRepository';
import { changeRecord } from '@/data/records/recordRepository';
import { deleteRecord, listDeletedRecords } from '@/data/records/trash';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { noConnection } from '@/test/sync/network';
import {
  addEachType,
  createPhone,
  mustSync,
  readData,
  startSync,
  startTeam,
  type Phone,
} from '@/test/sync/phones';
import { testNames } from './testNames';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const DAY = 86_400_000;
const yesterday = parseLocalDate('2026-12-20');
const team = startTeam();

async function expectSame(first: Phone, second: Phone) {
  const data = await readData(second);
  expect(data).toEqual(await readData(first));
  expect([await first.problems(), await second.problems()]).toEqual([[], []]);
  expect([await first.unsent(), await second.unsent()]).toEqual([0, 0]);
  return data;
}

it('SINK-2: gives the 40 records from before the account to the second phone', async () => {
  let before: unknown = null;
  const { first, second } = await team.pair(async (phone) => {
    const wallet = await phone.addWallet('Saldo pribadi', 1_234_567);
    for (let count = 1; count <= 20; count += 1) {
      await phone.spend(wallet, `Kopi ${count}`, count * 1_000);
      await phone.receive(wallet, `Uang kembali ${count}`, count * 1_000);
    }
    before = await readData(phone);
  });

  const data = await expectSame(first, second);
  expect(data).toEqual(before);
  expect(data.records).toHaveLength(40);
  expect(Object.values(data.balances)).toEqual([rupiah(1_234_567).amount]);
});

it('SINK-2, CAT-6, UMUM-5: gives each type of data with its history and the days in the trash', async () => {
  const { first, second } = await team.pair(addEachType);

  const data = await expectSame(first, second);
  const types = data.records.map((row) => (row as { type: string }).type);
  expect(new Set(types)).toEqual(new Set(['expense', 'income', 'transfer', 'adjustment']));
  expect(data.wallets).toHaveLength(3);
  expect(data.parts).toHaveLength(2);
  expect(data.categories).toHaveLength(1);
  expect(data.favorites).toHaveLength(1);
  const trash = await listDeletedRecords(second.context);
  expect(trash).toHaveLength(1);
  expect(trash).toEqual(await listDeletedRecords(first.context));
});

it('SINK-1: completes the sync of an account without a record', async () => {
  const phone = await createPhone('HP A');
  await team.signUp(phone);
  await startSync(phone);

  expect(await phone.sync()).toEqual({ code: 'done' });
  expect(await phone.unsent()).toBe(0);
  expect(await phone.state()).toBe('active');
  expect(await phone.problems()).toEqual([]);
});

it('SINK-3, CAT-9: brings together 10 records and 5 records from two offline phones', async () => {
  let wallet = '';
  const { first, second } = await team.pair(async (phone) => {
    wallet = await phone.addWallet('Tunai', 500_000);
  });
  team.network.goOffline();
  for (let count = 1; count <= 10; count += 1) await first.spend(wallet, `A${count}`, 1_000);
  for (let count = 1; count <= 5; count += 1) await second.spend(wallet, `B${count}`, 2_000);
  expect((await first.sync()).code).toBe('failed');
  expect([await first.unsent(), await second.unsent()]).toEqual([10, 5]);
  team.network.goOnline();
  await mustSync(first, second, first);

  const data = await expectSame(first, second);
  expect(data.records).toHaveLength(15);
  expect(data.balances[wallet]).toBe(rupiah(480_000).amount);
});

it('SINK-3: sends an addition, a change and a deletion that were made offline', async () => {
  let wallet = '';
  const { first, second } = await team.pair(async (phone) => {
    wallet = await phone.addWallet('Tunai', 500_000);
  });
  const fuel = await first.spend(wallet, 'Bensin', 30_000);
  const parking = await first.spend(wallet, 'Parkir', 5_000);
  await mustSync(first, second);
  team.network.goOffline();
  await first.spend(wallet, 'Kopi', 20_000);
  await first.change(fuel, 50_000);
  await deleteRecord(first.context, parking);
  team.network.goOnline();
  await mustSync(first, second);

  const data = await expectSame(first, second);
  expect(await second.names()).toEqual(['Bensin', 'Kopi']);
  expect(data.balances[wallet]).toBe(rupiah(430_000).amount);
  expect(await listDeletedRecords(second.context)).toHaveLength(1);
});

it.each([
  ['the first phone', [0, 1, 0]],
  ['the second phone', [1, 0, 1]],
])(
  'SINK-3, SINK-13: loses no change with a wrong clock when %s is the first to sync',
  async (_, order) => {
    let wallet = '';
    let record = '';
    const { first, second } = await team.pair(async (phone) => {
      wallet = await phone.addWallet('Tunai', 500_000);
      record = await phone.spend(wallet, 'Makan siang', 25_000);
    });
    second.context.setNow(new Date(second.context.now() - DAY).toISOString());
    await first.spend(wallet, 'Dari A', 1_000);
    await second.spend(wallet, 'Dari B', 2_000, { date: yesterday });
    await mustSync(first, second, first);
    await second.change(record, 35_000, { date: yesterday });
    const phones = [first, second];
    await mustSync(...order.flatMap((index) => phones[index] ?? []));

    const data = await expectSame(first, second);
    expect(await first.names()).toEqual(['Dari A', 'Dari B', 'Makan siang']);
    expect(data.balances[wallet]).toBe(rupiah(462_000).amount);
  },
);

it('SINK-3: activates an archived wallet that gets a record on the other phone', async () => {
  let wallet = '';
  const { first, second } = await team.pair(async (phone) => {
    wallet = await phone.addWallet('Uang harian', 0);
  });
  await archiveWallet(first.context, wallet);
  await second.receive(wallet, 'Uang jajan', 50_000);
  await mustSync(first, second, first, second, first);

  const data = await expectSame(first, second);
  expect(data.balances).toEqual({ [wallet]: rupiah(50_000).amount });
  for (const phone of [first, second]) {
    expect(await phone.count('wallets WHERE archived_at IS NOT NULL')).toBe(0);
  }
  const notices = await Promise.all(
    [first, second].map((phone) =>
      phone.count(`sync_notices WHERE kind = 'wallet_activated' AND subject_id = '${wallet}'`),
    ),
  );
  expect(Math.max(...notices.map((count) => count ?? 0))).toBe(1);
});

it('SINK-3, CAT-7: keeps one active category when each phone archives another one', async () => {
  const { first, second } = await team.pair(async ({ context }) => {
    const { expense } = await listCategories(context);
    for (const { id } of expense.slice(2)) await archiveCategory(context, id);
  });
  const [one, two] = (await listCategories(first.context)).expense;
  await archiveCategory(first.context, one?.id ?? '');
  await archiveCategory(second.context, two?.id ?? '');
  await mustSync(first, second, first, second);

  await expectSame(first, second);
  const active = `categories WHERE type = 'expense' AND archived_at IS NULL`;
  expect(await first.count(active)).toBe(1);
});

it('SINK-3: keeps a transfer, its two sides and its fee together at each stop', async () => {
  let wallets: string[] = [];
  const { first, second } = await team.pair(async (phone) => {
    wallets = [await phone.addWallet('Bank', 100_000), await phone.addWallet('Tunai', 0)];
  });
  const [bank = '', cash = ''] = wallets;
  await first.move(bank, cash, 50_000, 2_500);
  const before = { [bank]: rupiah(100_000).amount, [cash]: 0 };
  const after = { [bank]: rupiah(47_500).amount, [cash]: rupiah(50_000).amount };

  team.network.on('POST /v1/copy/changes', noConnection);
  expect((await first.sync()).code).toBe('failed');
  await mustSync(second);
  expect((await readData(second)).balances).toEqual(before);

  await mustSync(first);
  team.network.on('GET /v1/copy/changes', noConnection);
  expect((await second.sync()).code).toBe('failed');
  expect((await readData(second)).balances).toEqual(before);

  await mustSync(second);
  expect((await readData(second)).balances).toEqual(after);
  expect(await second.count('records')).toBe(2);
});

it('SINK-8: counts one unsent change when one record changes two times', async () => {
  let record = '';
  const { first, second } = await team.pair(async (phone) => {
    record = await phone.spend(await phone.addWallet('Tunai', 100_000), 'Kopi', 20_000);
  });
  await first.change(record, 25_000);
  await first.change(record, 30_000);
  expect(await first.unsent()).toBe(1);
  await mustSync(first, second);

  const data = await expectSame(first, second);
  expect(Object.values(data.balances)).toEqual([rupiah(70_000).amount]);
});

it('SINK-2: gives a record with a new category and a split to a phone that has neither', async () => {
  const { first, second } = await team.pair();
  const wallet = await first.addWallet('Tunai', 200_000);
  const own = first.context.newId();
  const record = await first.spend(wallet, 'Belanja', 100_000);
  await mustSync(first, second);
  const category = { id: own, type: 'expense', name: 'Kebun', icon: 'gift' } as const;
  await addCategory(second.context, category, testNames);
  const parts = [
    { categoryId: own, amount: rupiah(70_000) },
    { categoryId: second.fixtures.category('food'), amount: rupiah(50_000) },
  ];
  await changeRecord(
    second.context,
    second.fixtures.expense({
      id: record,
      walletId: wallet,
      name: 'Belanja',
      amount: rupiah(120_000),
      parts,
    }),
  );
  await mustSync(second, first);

  const data = await expectSame(first, second);
  expect(data.parts).toHaveLength(2);
  expect(data.balances[wallet]).toBe(rupiah(80_000).amount);
});
