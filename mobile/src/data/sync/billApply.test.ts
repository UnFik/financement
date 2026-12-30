import { randomUUID } from 'node:crypto';
import { changeBillDue, skipBillDue, stopBill } from '@/data/bills/bills';
import { deleteRecord, removeExpiredRecords } from '@/data/records/trash';
import { confirmRoutinePeriod } from '@/data/routines/confirm';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  categoryIds,
  billIds,
  billPair,
  electricity,
  internet,
  motor,
  pay,
  readBillData,
  setDay,
} from '@/test/sync/bills';
import { expectEqual } from '@/test/sync/changesOnServer';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';
import { expectNoQuestion } from '@/test/sync/questions';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

async function expectSameBills(first: Phone, second: Phone) {
  expect(await readBillData(second)).toEqual(await readBillData(first));
  expect([await first.count('sync_inbox'), await second.count('sync_inbox')]).toEqual([0, 0]);
  await expectEqual(first, second);
  await expectNoQuestion(first, second);
}

async function writeAllParts(phone: Phone, wallet: string) {
  const { context } = phone;
  await changeBillDue(
    context,
    {
      billId: billIds.internet,
      key: '2026-12',
      name: 'Internet',
      date: parseLocalDate('2026-12-25'),
      amount: rupiah(375_000),
      budget: { type: 'existing', categoryId: categoryIds.internet },
      addsToLimit: false,
      reminder: 1,
    },
    builtInIcons,
  );
  await pay(phone, wallet, {
    recordId: randomUUID(),
    billId: billIds.motor,
    amount: rupiah(300_000),
  });
  await pay(phone, wallet, { recordId: randomUUID() });
  await skipBillDue(context, { billId: billIds.internet, key: '2027-01' });
  await confirmRoutinePeriod(context, {
    routineId: billIds.salary,
    key: '2026-12',
    amount: rupiah(5_000_000),
  });
}

it('SINK-2: gives all parts of the bills and the regular records to the other phone', async () => {
  const { first, second, wallet } = await billPair(team, [electricity, internet, motor]);
  await writeAllParts(first, wallet);
  await mustSync(first, second);

  expect(await second.count('bill_payments WHERE is_counted = 1')).toBe(2);
  expect(await second.count('bill_dues')).toBe(2);
  await expectSameBills(first, second);
});

it('SINK-2: gives a stop, a taken back payment and an expired payment to the other phone', async () => {
  const { first, second, wallet } = await billPair(team, [electricity, motor]);
  const record = randomUUID();
  await pay(first, wallet, { recordId: record });
  await mustSync(first, second);
  await deleteRecord(first.context, record);
  await stopBill(first.context, billIds.motor);
  await mustSync(first, second);
  await expectSameBills(first, second);

  setDay('2027-02-10', first, second);
  await removeExpiredRecords(first.context);
  await mustSync(first, second);

  expect(await second.count('bill_payments')).toBe(0);
  expect(await second.count(`records WHERE id = '${record}'`)).toBe(0);
  await expectSameBills(first, second);
});

it('D-9: never shows a payment without its record or its link, after each change', async () => {
  const { first, second, wallet } = await billPair(team, [electricity, motor]);
  const records = [randomUUID(), randomUUID()];
  await pay(first, wallet, { recordId: records[0]! });
  await pay(first, wallet, {
    recordId: records[1]!,
    billId: billIds.motor,
    amount: rupiah(620_000),
  });
  await mustSync(first);
  const seen: { linked: number; recorded: number }[] = [];
  const look = async () => {
    const asked = `(SELECT value FROM json_each('${JSON.stringify(records)}'))`;
    seen.push({
      linked: (await second.count(`bill_payments WHERE record_id IN ${asked}`))!,
      recorded: (await second.count(`records WHERE id IN ${asked}`))!,
    });
  };
  team.network.on(
    'GET /v1/copy/changes',
    async (sent, pass) => {
      await look();
      Object.assign(sent, { route: sent.route.replace('limit=100', 'limit=1') });
      return pass();
    },
    Number.POSITIVE_INFINITY,
  );
  await mustSync(second);
  team.network.goOnline();
  await look();

  expect(seen.length).toBeGreaterThan(4);
  for (const { linked, recorded } of seen) expect(linked).toBe(recorded);
  expect(seen.at(-1)).toEqual({ linked: 2, recorded: 2 });
  await mustSync(first);
  await expectSameBills(first, second);
});

it('D-14: archives a finished one-time budget on the two phones without a question', async () => {
  const service = {
    ...electricity,
    name: 'Servis motor',
    schedule: { kind: 'once' as const, date: parseLocalDate('2026-12-10') },
  };
  const { first, second, wallet } = await billPair(team, [service]);
  await pay(first, wallet, { recordId: randomUUID() });
  await mustSync(first, second);
  team.network.goOffline();
  setDay('2027-01-05', first, second);
  team.network.goOnline();
  await mustSync(first, second, first);

  expect(await second.count('categories WHERE auto_archived = 1')).toBe(1);
  await expectSameBills(first, second);
});
