import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { getRecord } from '@/data/records/recordRepository';
import { deleteRecord, removeExpiredRecords } from '@/data/records/trash';
import { archiveWallet } from '@/data/wallets/walletRepository';
import { nextRoutineDate, skippedPeriods, waitingPeriods } from '@/domain/bills/routines';
import { DomainError } from '@/domain/errors';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah, sumMoney } from '@/domain/money';
import { InputError } from '@/domain/records/inputError';
import { OpeningDateError } from '@/domain/wallets/openingDateError';
import { createTestData, type TestData } from '@/test/createTestData';
import { createFailingDriver } from '@/test/failingDriver';
import { confirmRoutinePeriod, type RoutineConfirmation } from './confirm';
import { routineRecordId } from './ids';
import {
  changeRoutineSchedule,
  listRoutines,
  saveRoutine,
  skipRoutinePeriod,
  stopRoutine,
  takeRoutineSkipBack,
  type NewRoutine,
} from './routines';

async function setUp(start = '2026-10-01', data?: TestData) {
  const context = data ?? (await createTestData());
  context.setNow(start);
  const records = await createRecordFixtures(context);
  const openingDate = parseLocalDate('2026-10-01');
  await records.addWallet('main', 1_000_000, { type: 'bank', openingDate });
  await records.addWallet('savings', 0, { type: 'bank', openingDate });
  const salary: NewRoutine = {
    id: 'salary',
    type: 'income',
    name: 'Gaji',
    amount: rupiah(5_000_000),
    day: 25,
    categoryId: records.category('salary'),
    walletId: 'main',
    toWalletId: null,
  };
  const transfer: NewRoutine = {
    ...salary,
    id: 'saving',
    type: 'transfer',
    name: 'Tabungan',
    amount: rupiah(500_000),
    day: 26,
    categoryId: null,
    toWalletId: 'savings',
  };
  return { ...records, data: context, salary, transfer };
}

async function salaryAt(today: string) {
  const fixtures = await setUp();
  await saveRoutine(fixtures.data, fixtures.salary);
  fixtures.data.setNow(today);
  return fixtures;
}

async function routineOf(data: TestData, id = 'salary') {
  return (await listRoutines(data)).find((routine) => routine.id === id)!;
}

const todayIn = (data: TestData) => parseLocalDate(new Date(data.now()).toISOString().slice(0, 10));

const waiting = async (data: TestData, id = 'salary') =>
  waitingPeriods(await routineOf(data, id), todayIn(data)).map(({ date }) => date);

const waitingSum = async (data: TestData) =>
  sumMoney(waitingPeriods(await routineOf(data), todayIn(data)).map(({ amount }) => amount))
    .amount / 100;

const next = async (data: TestData, id = 'salary') =>
  nextRoutineDate((await routineOf(data, id)).values, todayIn(data));

const balance = async (wallet: Promise<{ amount: number } | undefined>) =>
  (await wallet)!.amount / 100;

const confirmation = (values: Partial<RoutineConfirmation> = {}): RoutineConfirmation => ({
  routineId: 'salary',
  key: '2026-10',
  amount: rupiah(5_000_000),
  ...values,
});

const october = { routineId: 'salary', key: '2026-10' } as const;
const recordId = routineRecordId('salary', '2026-10');

const everything = async ({ database }: TestData) =>
  Promise.all(
    ['records', 'routines', 'routine_periods', 'change_log', 'wallets'].map((table) =>
      database.all(`SELECT * FROM ${table}`),
    ),
  );

describe('a schedule for a regular record', () => {
  it('R-1: saves a salary with the next date and no balance change', async () => {
    const { data, salary, balanceOf } = await setUp('2026-12-21');

    await saveRoutine(data, salary);

    expect(await next(data)).toBe('2026-12-25');
    expect(await waiting(data)).toEqual([]);
    expect(await balance(balanceOf('main'))).toBe(1_000_000);
  });

  it('R-1: saves a transfer with its two wallets', async () => {
    const { data, transfer, balanceOf } = await setUp('2026-12-21');

    await saveRoutine(data, transfer);

    expect((await routineOf(data, 'saving')).values.terms[0]).toMatchObject({
      wallet_id: 'main',
      to_wallet_id: 'savings',
    });
    expect(await balance(balanceOf('savings'))).toBe(0);
  });

  it('refuses a transfer to the same wallet and an income without a category', async () => {
    const { data, salary, transfer } = await setUp();

    expect(() => saveRoutine(data, { ...transfer, toWalletId: 'main' })).toThrow(InputError);
    expect(() => saveRoutine(data, { ...salary, categoryId: null })).toThrow(InputError);

    expect(await listRoutines(data)).toEqual([]);
  });

  it('keeps one schedule after two saves', async () => {
    const { data, salary } = await setUp();

    await Promise.all([saveRoutine(data, salary), saveRoutine(data, salary)]);

    expect(await listRoutines(data)).toHaveLength(1);
  });
});

describe('a period that waits', () => {
  it('R-1.1: waits on its day and changes no balance', async () => {
    const { data, balanceOf } = await salaryAt('2026-10-25');

    expect(await waiting(data)).toEqual(['2026-10-25']);
    expect(await balance(balanceOf('main'))).toBe(1_000_000);
  });

  it('R-1.1: makes one income with the date of the schedule', async () => {
    const { data, balanceOf } = await salaryAt('2026-10-27');

    await confirmRoutinePeriod(data, confirmation());

    expect(await balance(balanceOf('main'))).toBe(6_000_000);
    expect(await getRecord(data, recordId)).toMatchObject({
      kind: 'income',
      date: '2026-10-25',
      createdAt: Date.parse('2026-10-25T00:00:00Z'),
    });
    expect(await waiting(data)).toEqual([]);
  });

  it('R-1.1: makes one record after two fast taps', async () => {
    const { data, balanceOf } = await salaryAt('2026-10-27');

    await Promise.all([
      confirmRoutinePeriod(data, confirmation()),
      confirmRoutinePeriod(data, confirmation()),
    ]);

    expect(await balance(balanceOf('main'))).toBe(6_000_000);
  });

  it('confirms a transfer', async () => {
    const { data, transfer, balanceOf } = await setUp();
    await saveRoutine(data, transfer);
    data.setNow('2026-10-26');

    await confirmRoutinePeriod(
      data,
      confirmation({ routineId: 'saving', amount: rupiah(500_000) }),
    );

    expect(await balance(balanceOf('main'))).toBe(500_000);
    expect(await balance(balanceOf('savings'))).toBe(500_000);
    expect((await getPeriodBudgets(data)).total.used.amount).toBe(0);
  });

  it.each([
    ['at once', '2026-10-27'],
    ['after the record was removed', '2026-12-01'],
  ])('waits again after a deletion and makes the same record %s', async (_, later) => {
    const { data, balanceOf } = await salaryAt('2026-10-27');
    await confirmRoutinePeriod(data, confirmation());
    await deleteRecord(data, recordId);
    expect(await balance(balanceOf('main'))).toBe(1_000_000);
    data.setNow(later);
    await removeExpiredRecords(data);
    expect(await waiting(data)).toContain('2026-10-25');

    await confirmRoutinePeriod(data, confirmation({ amount: rupiah(4_000_000) }));

    expect(await balance(balanceOf('main'))).toBe(5_000_000);
    expect(await getRecord(data, recordId)).toMatchObject({ date: '2026-10-25' });
    expect(await data.database.all('SELECT id FROM records')).toEqual([{ id: recordId }]);
  });

  it('changes the amount of one period only', async () => {
    const { data, balanceOf } = await salaryAt('2026-12-21');

    await confirmRoutinePeriod(data, confirmation({ amount: rupiah(4_750_000) }));

    expect(await balance(balanceOf('main'))).toBe(5_750_000);
    expect(await waiting(data)).toEqual(['2026-11-25']);
    expect(await waitingSum(data)).toBe(5_000_000);
    expect((await routineOf(data)).values.terms[0]!.amount).toBe(rupiah(5_000_000).amount);
  });

  it('makes no record for Rp 0', async () => {
    const { data } = await salaryAt('2026-12-21');

    expect(() => confirmRoutinePeriod(data, confirmation({ amount: rupiah(0) }))).toThrow(
      InputError,
    );
    expect(await data.database.all('SELECT id FROM records')).toEqual([]);
  });

  it('refuses a period that did not come', async () => {
    const { data } = await salaryAt('2026-10-24');

    await expect(confirmRoutinePeriod(data, confirmation())).rejects.toThrow(
      new DomainError('period_not_waiting'),
    );
  });

  it('D-12: refuses an archived wallet and still skips', async () => {
    const { data, salary } = await setUp();
    await saveRoutine(data, { ...salary, walletId: 'savings' });
    await archiveWallet(data, 'savings');
    data.setNow('2026-10-25');

    await expect(confirmRoutinePeriod(data, confirmation())).rejects.toThrow(
      new DomainError('wallet_archived'),
    );
    await skipRoutinePeriod(data, october);

    expect(await waiting(data)).toEqual([]);
  });

  it('asks before a date earlier than the first balance of the wallet', async () => {
    const { data, addWallet, salary, balanceOf } = await setUp();
    await addWallet('new', 100_000, { openingDate: parseLocalDate('2026-10-01') });
    await saveRoutine(data, { ...salary, walletId: 'new' });
    await data.database.run("UPDATE wallets SET opening_date = '2026-11-01' WHERE id = 'new'");
    data.setNow('2026-11-02');

    await expect(confirmRoutinePeriod(data, confirmation())).rejects.toThrow(OpeningDateError);
    await confirmRoutinePeriod(data, confirmation({ movesOpeningBalance: true }));

    expect(await balance(balanceOf('new'))).toBe(100_000);
  });

  it('D-9: leaves all or nothing after a stop at each write', async () => {
    let isDone = false;
    let calls = 0;
    for (; !isDone; calls += 1) {
      const { driver, failAfter } = createFailingDriver();
      const fixtures = await setUp('2026-10-01', await createTestData(undefined, driver));
      await saveRoutine(fixtures.data, fixtures.salary);
      fixtures.data.setNow('2026-10-25');
      const before = await everything(fixtures.data);

      failAfter(calls);
      isDone = await confirmRoutinePeriod(fixtures.data, confirmation()).then(
        () => true,
        () => false,
      );
      failAfter(Infinity);

      if (!isDone) expect(await everything(fixtures.data)).toEqual(before);
    }
    expect(calls).toBeGreaterThan(5);
  });
});

describe('a skip of one period', () => {
  it('closes only the selected period without a record', async () => {
    const { data, balanceOf } = await salaryAt('2026-12-21');

    await skipRoutinePeriod(data, october);
    await skipRoutinePeriod(data, october);

    expect(await waiting(data)).toEqual(['2026-11-25']);
    expect(await waitingSum(data)).toBe(5_000_000);
    expect(await data.database.all('SELECT id FROM records')).toEqual([]);
    expect(await balance(balanceOf('main'))).toBe(1_000_000);
  });

  it('gives the next period when it comes', async () => {
    const { data } = await salaryAt('2026-12-21');
    await skipRoutinePeriod(data, october);
    await skipRoutinePeriod(data, { routineId: 'salary', key: '2026-11' });

    data.setNow('2026-12-25');

    expect(await waiting(data)).toEqual(['2026-12-25']);
  });

  it('takes the skip back and then confirms the period', async () => {
    const { data, balanceOf } = await salaryAt('2026-12-21');
    await skipRoutinePeriod(data, october);

    await takeRoutineSkipBack(data, october);

    expect(await waiting(data)).toEqual(['2026-10-25', '2026-11-25']);
    expect(await waitingSum(data)).toBe(10_000_000);
    expect(await balance(balanceOf('main'))).toBe(1_000_000);
    await confirmRoutinePeriod(data, confirmation());
    expect(await waiting(data)).toEqual(['2026-11-25']);
  });
});

describe('a stop of a schedule', () => {
  it('keeps the periods that wait and gives no new period', async () => {
    const { data } = await salaryAt('2026-12-21');
    await confirmRoutinePeriod(data, confirmation());

    await stopRoutine(data, 'salary');
    data.setNow('2026-12-25');

    expect(await waiting(data)).toEqual(['2026-11-25']);
    expect(await next(data)).toBeNull();
    expect(await getRecord(data, recordId)).not.toBeNull();
  });

  it('keeps the take back of a skip before the stop', async () => {
    const { data } = await salaryAt('2026-12-21');
    await skipRoutinePeriod(data, october);
    await stopRoutine(data, 'salary');

    const skipped = skippedPeriods(await routineOf(data), todayIn(data));
    expect(skipped.map(({ date }) => date)).toEqual(['2026-10-25']);
    await takeRoutineSkipBack(data, october);

    expect(await waiting(data)).toEqual(['2026-10-25', '2026-11-25']);
  });
});

describe('a long time without the app', () => {
  it('R-1.2: keeps each period, the oldest first', async () => {
    const { data } = await salaryAt('2026-12-21');

    expect(await waiting(data)).toEqual(['2026-10-25', '2026-11-25']);
    expect(await waitingSum(data)).toBe(10_000_000);
    expect(await next(data)).toBe('2026-12-25');
  });

  it('TAG-1: uses the last day of a short month for day 31', async () => {
    const { data, salary } = await setUp('2027-02-01');
    await saveRoutine(data, { ...salary, day: 31 });

    data.setNow('2027-04-01');

    expect(await waiting(data)).toEqual(['2027-02-28', '2027-03-31']);
  });
});

describe('a changed schedule', () => {
  it('does not change the past', async () => {
    const { data, salary } = await salaryAt('2026-12-21');
    await confirmRoutinePeriod(data, confirmation());

    await changeRoutineSchedule(data, {
      ...salary,
      routineId: 'salary',
      amount: rupiah(5_500_000),
    });

    expect(await waitingSum(data)).toBe(5_000_000);
    expect(await getRecord(data, recordId)).toMatchObject({ amount: rupiah(5_000_000) });
    data.setNow('2026-12-25');
    expect(await waiting(data)).toEqual(['2026-11-25', '2026-12-25']);
    expect(await waitingSum(data)).toBe(10_500_000);
  });

  it('writes nothing without a change', async () => {
    const { data, salary } = await salaryAt('2026-12-21');
    const before = await everything(data);

    await changeRoutineSchedule(data, { ...salary, routineId: 'salary' });

    expect(await everything(data)).toEqual(before);
  });
});
