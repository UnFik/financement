import { randomUUID } from 'node:crypto';
import { skipBillDue, stopBill } from '@/data/bills/bills';
import { confirmRoutinePeriod } from '@/data/routines/confirm';
import { listRoutines, saveRoutine, skipRoutinePeriod } from '@/data/routines/routines';
import type { MonthKey } from '@/domain/bills/billValues';
import { rupiah } from '@/domain/money';
import { addBill, billIds, internet, pay, readBillData, salaryOf, setDay } from '@/test/sync/bills';
import { expectEqual } from '@/test/sync/changesOnServer';
import { createPhone, mustSync, startSync, startTeam, type Phone } from '@/test/sync/phones';
import { getJoinQuestion, mergeRecords } from './join';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const OWN_BILL = 'b1000000-0000-4000-8000-000000000005';
const ownInternet = {
  ...internet,
  id: OWN_BILL,
  amount: rupiah(300_000),
  budget: { type: 'new' as const, categoryId: 'c1000000-0000-4000-8000-000000000005' },
};
const OWN_SALARY = 'b1000000-0000-4000-8000-000000000006';
const december = '2026-12' as MonthKey;

async function addOwnSalary(phone: Phone, wallet: string) {
  await confirmRoutinePeriod(phone.context, {
    routineId: OWN_SALARY,
    key: december,
    amount: rupiah(5_000_000),
  });
  await skipRoutinePeriod(phone.context, { routineId: OWN_SALARY, key: '2027-01' as MonthKey });
}

async function meetTwoSets() {
  const first = await createPhone('HP A');
  const firstWallet = await first.addWallet('Rekening Utama', 5_000_000);
  const second = await createPhone('HP B');
  const secondWallet = await second.addWallet('Rekening Utama', 2_000_000);
  setDay('2026-12-01', first, second);
  await addBill(first, internet);
  await addBill(second, ownInternet);
  await saveRoutine(second.context, { ...salaryOf(second, secondWallet), id: OWN_SALARY });
  setDay('2027-01-26', first, second);

  await pay(first, firstWallet, {
    recordId: randomUUID(),
    billId: billIds.internet,
    amount: rupiah(350_000),
  });
  const credentials = await team.signUp(first);
  const code = await startSync(first);
  await mustSync(first);

  await pay(second, secondWallet, {
    recordId: randomUUID(),
    billId: OWN_BILL,
    amount: rupiah(100_000),
  });
  await skipBillDue(second.context, { billId: OWN_BILL, key: '2027-01' as MonthKey });
  await stopBill(second.context, OWN_BILL);
  await addOwnSalary(second, secondWallet);

  await team.join(second, credentials, code);
  await mustSync(second);
  return { first, second };
}

const billsOf = async ({ context }: Phone) =>
  (await context.database.all<{ id: string }>('SELECT id FROM bills ORDER BY id')).map(
    ({ id }) => id,
  );

it('SINK-7: sends no bill and no regular record before the selection', async () => {
  const { first, second } = await meetTwoSets();
  const own = await readBillData(second);

  expect(await second.state()).toBe('join_question');
  expect(await getJoinQuestion(second.context)).toEqual({ onPhone: 2, inAccount: 1 });
  const unsent = await second.unsent();
  await mustSync(second, first);
  expect(await second.unsent()).toBe(unsent);
  expect(await readBillData(second)).toEqual(own);
  expect(await billsOf(first)).toEqual([billIds.internet]);
  expect(await listRoutines(first.context)).toEqual([]);
});

it('SINK-7: keeps two bills with one name and their payments on all phones', async () => {
  const { first, second } = await meetTwoSets();

  await mergeRecords(second.context);
  await mustSync(second, first, second);

  for (const phone of [first, second]) {
    expect(await billsOf(phone)).toEqual([billIds.internet, OWN_BILL]);
    expect(await phone.count('bill_payments WHERE is_counted = 1')).toBe(2);
    expect(await phone.count('bill_dues WHERE is_skipped = 1')).toBe(1);
    expect((await listRoutines(phone.context)).map(({ id }) => id)).toEqual([OWN_SALARY]);
    expect(await phone.count('routine_periods')).toBe(1);
    expect(await phone.count('sync_inbox')).toBe(0);
    expect(await phone.count("categories WHERE id LIKE 'c1000000-%'")).toBe(2);
  }
  expect(await readBillData(second)).toEqual(await readBillData(first));
  await expectEqual(first, second);
});
