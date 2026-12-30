import { createRecordFixtures } from '@/data/records/recordFixtures';
import { deleteRecord, restoreRecord } from '@/data/records/trash';
import { skippedPeriods, waitingPeriods } from '@/domain/bills/routines';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData } from '@/test/createTestData';
import { createFailingDriver } from '@/test/failingDriver';
import { confirmRoutinePeriod } from './confirm';
import { routineRecordId } from './ids';
import { listRoutines, saveRoutine, skipRoutinePeriod } from './routines';

const october = { routineId: 'salary', key: '2026-10' } as const;
const recordId = routineRecordId('salary', '2026-10');
const today = parseLocalDate('2026-10-25');

async function skippedAfterDelete(data?: Awaited<ReturnType<typeof createTestData>>) {
  const context = data ?? (await createTestData());
  context.setNow('2026-10-01');
  const records = await createRecordFixtures(context);
  await records.addWallet('main', 1_000_000, {
    type: 'bank',
    openingDate: parseLocalDate('2026-10-01'),
  });
  await saveRoutine(context, {
    id: 'salary',
    type: 'income',
    name: 'Gaji',
    amount: rupiah(5_000_000),
    day: 25,
    categoryId: records.category('salary'),
    walletId: 'main',
    toWalletId: null,
  });
  context.setNow('2026-10-25');
  await confirmRoutinePeriod(context, { ...october, amount: rupiah(5_000_000) });
  await deleteRecord(context, recordId);
  await skipRoutinePeriod(context, october);
  return context;
}

async function stateOf(data: Awaited<ReturnType<typeof createTestData>>) {
  const [routine] = await listRoutines(data);
  return {
    records: (await data.database.all('SELECT id FROM records WHERE deleted_at IS NULL')).length,
    skipped: skippedPeriods(routine!, today).map(({ key }) => key),
    waiting: waitingPeriods(routine!, today).map(({ key }) => key),
  };
}

test('R-1.2: a restore of the record of a skipped period takes the skip away', async () => {
  const data = await skippedAfterDelete();
  expect(await stateOf(data)).toEqual({ records: 0, skipped: ['2026-10'], waiting: [] });

  await restoreRecord(data, recordId);

  expect(await stateOf(data)).toEqual({ records: 1, skipped: [], waiting: [] });

  await deleteRecord(data, recordId);
  expect(await stateOf(data)).toEqual({ records: 0, skipped: [], waiting: ['2026-10'] });
});

test('R-1.2: a restore that stops at a write leaves the record and the skip', async () => {
  let isDone = false;
  let calls = 0;
  for (; !isDone; calls += 1) {
    const { driver, failAfter } = createFailingDriver();
    const data = await skippedAfterDelete(await createTestData(undefined, driver));
    const before = await stateOf(data);

    failAfter(calls);
    isDone = await restoreRecord(data, recordId).then(
      () => true,
      () => false,
    );
    failAfter(Infinity);

    if (!isDone) expect(await stateOf(data)).toEqual(before);
  }
  expect(calls).toBeGreaterThan(3);
});
