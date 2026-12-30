import {
  changeBill,
  changeBillDue,
  skipBillDue,
  stopBill,
  takeBillSkipBack,
} from '@/data/bills/bills';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { confirmRoutinePeriod } from '@/data/routines/confirm';
import { routineRecordId } from '@/data/routines/ids';
import { readWallets } from '@/data/wallets/walletRows';
import {
  changeRoutineSchedule,
  skipRoutinePeriod,
  stopRoutine,
  listRoutines,
} from '@/data/routines/routines';
import { todayOf } from '@/data/context';
import { waitingPeriods } from '@/domain/bills/routines';
import type { MonthKey } from '@/domain/bills/billValues';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  billIds,
  billPair,
  categoryIds,
  electricity,
  internet,
  motor,
  pay,
  readBillData,
  salaryOf,
  setDay,
} from '@/test/sync/bills';
import { expectEqual } from '@/test/sync/changesOnServer';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';
import { chooseBillAnswer, listBillQuestions, type BillQuestion } from './billQuestions';
import { listQuestions, chooseVersion } from './questions';
import { getSyncStatus } from './status';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const december = '2026-12' as MonthKey;
const first19 = '11111111-1111-4111-8111-111111111111';
const second19 = '22222222-2222-4222-8222-222222222222';
const electricityDue = { billId: billIds.electricity, key: december };
const salaryDue = { routineId: billIds.salary, key: december };
const salaryRecord = routineRecordId(billIds.salary, december);

const balanceOf = async ({ context }: Phone) =>
  (await readWallets(context.database, '1')).find(({ name }) => name === 'Rekening Utama')!.balance;

const liveRecords = async ({ context }: Phone) =>
  (
    await context.database.all<{ id: string }>(
      'SELECT id FROM records WHERE deleted_at IS NULL ORDER BY id',
    )
  ).map(({ id }) => id);

async function expectEnded(...phones: readonly Phone[]) {
  await mustSync(...phones, ...phones);
  const [one, two] = phones;
  for (const phone of phones) {
    expect(await listBillQuestions(phone.context)).toEqual([]);
    expect(await listQuestions(phone.context)).toEqual([]);
  }
  expect(await readBillData(two!)).toEqual(await readBillData(one!));
  await expectEqual(...phones);
}

async function onlyQuestion<Kind extends BillQuestion['kind']>(phone: Phone, kind: Kind) {
  const questions = await listBillQuestions(phone.context);
  expect(questions).toHaveLength(1);
  expect((await getSyncStatus(phone.context)).billQuestions).toEqual([
    { kind, id: questions[0]!.id },
  ]);
  return questions[0] as Extract<BillQuestion, { kind: Kind }>;
}

const changeFromNowOn = (phone: Phone, amount: number) =>
  changeBill(
    phone.context,
    {
      billId: billIds.internet,
      key: december,
      name: 'Internet',
      isChanging: false,
      amount: rupiah(amount),
      budget: { type: 'existing', categoryId: categoryIds.internet },
      addsToLimit: false,
      reminder: 1,
      schedule: { kind: 'monthly', day: 25 },
      payments: null,
    },
    builtInIcons,
  );

const changeThisOne = (phone: Phone, amount: number) =>
  changeBillDue(
    phone.context,
    {
      billId: billIds.internet,
      key: december,
      name: 'Internet',
      date: parseLocalDate('2026-12-25'),
      amount: rupiah(amount),
      budget: { type: 'existing', categoryId: categoryIds.internet },
      addsToLimit: false,
      reminder: 1,
    },
    builtInIcons,
  );

describe('SINK-5, SINK-6, D-11: different changes of one bill', () => {
  it('uses the version of the server with a mark until one answer ends it', async () => {
    const { first, second } = await billPair(team, [internet]);
    await changeFromNowOn(first, 375_000);
    await changeFromNowOn(second, 400_000);
    await mustSync(second, first, second);
    const question = await onlyQuestion(first, 'versions');
    const amountOf = async (phone: Phone) =>
      (await phone.context.database.first<{ terms: string }>('SELECT terms FROM bills'))!.terms;
    expect(await amountOf(first)).toContain('400000');
    expect(await amountOf(second)).toContain('400000');
    expect(question.previousAmount).toEqual(rupiah(350_000));
    expect(question.since?.key).toBe(december);
    const { item, versions } = question.question;
    const other = versions.find(({ id }) => id !== question.question.shownId)!;
    const seen = versions.map(({ id }) => id);
    expect(
      await chooseBillAnswer(first.context, { kind: 'versions', item, versionId: other.id, seen }),
    ).toBe('saved');
    await expectEnded(first, second);
    expect(await amountOf(second)).toContain('375000');
  });

  it.each([true, false])(
    'applies one period and all later periods without a question (%s)',
    async (isFirstEarlier) => {
      const { first, second } = await billPair(team, [internet]);
      await changeThisOne(first, 375_000);
      setDay('2026-12-25', second);
      await changeFromNowOn(second, 400_000);
      setDay('2026-12-26', second);
      await mustSync(...(isFirstEarlier ? [first, second, first] : [second, first, second]));
      await expectEnded(first, second);
      const data = await readBillData(first);
      expect(JSON.stringify(data)).toContain('375000');
      expect(JSON.stringify(data)).toContain('400000');
    },
  );

  it('asks which version of a schedule is correct', async () => {
    const { first, second, wallet } = await billPair(team, []);
    const change = (phone: Phone, amount: number) =>
      changeRoutineSchedule(phone.context, {
        ...salaryOf(phone, wallet),
        routineId: billIds.salary,
        amount: rupiah(amount),
      });
    await change(first, 5_250_000);
    await change(second, 5_500_000);
    await mustSync(second, first, second);
    const question = await onlyQuestion(first, 'versions');
    expect(question.previousAmount).toEqual(rupiah(5_000_000));
    expect(question.since).toEqual({ key: '2027-01', date: '2027-01-25' });
    const { item, shownId, versions } = question.question;
    const seen = versions.map(({ id }) => id);
    await chooseBillAnswer(second.context, { kind: 'versions', item, versionId: shownId, seen });
    expect(JSON.stringify(await readBillData(second))).toContain('5500000');
  });

  it.each([
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ])('keeps the record of a paid and skipped bill (%s, paid %s)', async (isPayerFirst, isPaid) => {
    const { first, second, wallet } = await billPair(team);
    await pay(first, wallet, { recordId: first19 });
    await skipBillDue(second.context, electricityDue);
    await mustSync(...(isPayerFirst ? [first, second, first] : [second, first, second]));
    for (const phone of [first, second]) expect(await liveRecords(phone)).toEqual([first19]);
    const question = await onlyQuestion(second, 'paid_skipped');
    expect(question).toMatchObject({ name: 'Listrik', date: '2026-12-19' });
    const seen = question.payments.map(({ recordId }) => recordId);
    expect(
      await chooseBillAnswer(second.context, {
        kind: 'paid_skipped',
        ...electricityDue,
        isPaid,
        seen,
      }),
    ).toBe('saved');
    await expectEnded(second, first);
    expect(await liveRecords(first)).toEqual(isPaid ? [first19] : []);
  });

  it('takes a skip back on the two phones without a question', async () => {
    const { first, second } = await billPair(team);
    await skipBillDue(first.context, electricityDue);
    await mustSync(first, second);
    await takeBillSkipBack(first.context, electricityDue);
    await mustSync(first, second);
    await expectEnded(first, second);
  });

  it('pays and stops without a question', async () => {
    const { first, second, wallet } = await billPair(team);
    await pay(first, wallet, { recordId: first19 });
    await stopBill(second.context, billIds.electricity);
    await mustSync(first, second);
    await expectEnded(first, second);
    expect(await liveRecords(second)).toEqual([first19]);
  });
});

describe('TAG-2, UMUM-5: two offline payments of one due date', () => {
  it('counts one payment and keeps the selected one', async () => {
    const { first, second, wallet } = await billPair(team);
    await pay(first, wallet, { recordId: first19 });
    await pay(second, wallet, { recordId: second19 });
    await mustSync(second, first, second);
    for (const phone of [first, second]) expect(await balanceOf(phone)).toEqual(rupiah(4_515_000));
    const question = await onlyQuestion(first, 'payments');
    expect(question.payments.map(({ recordId, isCounted }) => [recordId, isCounted])).toEqual([
      [second19, true],
      [first19, false],
    ]);
    const seen = question.payments.map(({ recordId }) => recordId);
    const answer = { kind: 'payments' as const, ...electricityDue, seen };
    expect(await chooseBillAnswer(first.context, { ...answer, keptRecordIds: [first19] })).toBe(
      'saved',
    );
    expect(await chooseBillAnswer(first.context, { ...answer, keptRecordIds: [second19] })).toBe(
      'changed',
    );
    await expectEnded(first, second);
    for (const phone of [first, second]) {
      expect(await liveRecords(phone)).toEqual([first19]);
      expect(await balanceOf(phone)).toEqual(rupiah(4_515_000));
    }
  });

  it('counts two parts that fit, and two different due dates, without a question', async () => {
    const { first, second, wallet } = await billPair(team, [motor, electricity]);
    const part = { billId: billIds.motor, key: december };
    await pay(first, wallet, {
      ...part,
      recordId: '33333333-3333-4333-8333-333333333333',
      amount: rupiah(300_000),
    });
    await pay(second, wallet, {
      ...part,
      recordId: '44444444-4444-4444-8444-444444444444',
      amount: rupiah(320_000),
    });
    await pay(first, wallet, { recordId: first19 });
    setDay('2027-01-10', first, second);
    await pay(second, wallet, { recordId: second19, key: '2027-01' as MonthKey });
    await mustSync(first, second);
    await expectEnded(first, second);
    expect(await balanceOf(first)).toEqual(rupiah(5_000_000 - 620_000 - 970_000));
  });
});

describe.each(['Asia/Jakarta', 'America/New_York'])(
  'R-1.1: a regular record with two answers, HP B in %s',
  (zone) => {
    const salaryPair = async () => {
      const pair = await billPair(team, []);
      pair.second.context.setTimeZone(zone);
      return pair;
    };

    const confirm = (phone: Phone, amount: number) =>
      confirmRoutinePeriod(phone.context, { ...salaryDue, amount: rupiah(amount) });

    it('asks for the salary when the amounts differ', async () => {
      const { first, second } = await salaryPair();
      await confirm(first, 4_750_000);
      await confirm(second, 5_000_000);
      await mustSync(second, first, second);
      const [question] = await listQuestions(first.context);
      expect(question?.routine).toMatchObject({ name: 'Gaji', date: '2026-12-25' });
      for (const phone of [first, second])
        expect(await balanceOf(phone)).toEqual(rupiah(10_000_000));
      const { item, shownId, versions } = question!;
      await chooseVersion(first.context, {
        item,
        versionId: shownId,
        seen: versions.map(({ id }) => id),
      });
      await expectEnded(first, second);
    });

    it.each([
      [true, true],
      [false, false],
      [true, false],
      [false, true],
    ])('asks about a confirmed and skipped period (%s, %s)', async (isConfirmFirst, isRecorded) => {
      const { first, second } = await salaryPair();
      await confirm(first, 5_000_000);
      await skipRoutinePeriod(second.context, salaryDue);
      await mustSync(...(isConfirmFirst ? [first, second, first] : [second, first, second]));
      for (const phone of [first, second]) {
        expect(await liveRecords(phone)).toEqual([salaryRecord]);
      }
      const question = await onlyQuestion(second, 'confirmed_skipped');
      expect(question).toMatchObject({ name: 'Gaji', date: '2026-12-25' });
      expect(
        await chooseBillAnswer(second.context, {
          kind: 'confirmed_skipped',
          ...salaryDue,
          isRecorded,
        }),
      ).toBe('saved');
      await expectEnded(second, first);
      expect(await liveRecords(first)).toEqual(isRecorded ? [salaryRecord] : []);
    });

    it('confirms and stops without a question', async () => {
      const { first, second } = await salaryPair();
      await confirm(first, 5_000_000);
      await stopRoutine(second.context, billIds.salary);
      await mustSync(first, second);
      await expectEnded(first, second);
      expect(await liveRecords(second)).toEqual([salaryRecord]);
    });

    it('shows one waiting period and records the same salary one time', async () => {
      const { first, second } = await salaryPair();
      for (const phone of [first, second]) {
        const [routine] = await listRoutines(phone.context);
        expect(waitingPeriods(routine!, todayOf(phone.context))).toHaveLength(1);
      }
      await confirm(first, 5_000_000);
      await confirm(second, 5_000_000);
      await mustSync(second, first, second);
      await expectEnded(first, second);
      for (const phone of [first, second]) {
        expect(await liveRecords(phone)).toEqual([salaryRecord]);
        expect(await balanceOf(phone)).toEqual(rupiah(10_000_000));
      }
    });
  },
);
