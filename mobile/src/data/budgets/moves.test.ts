import { saveRecord } from '@/data/records/recordRepository';
import { listHistory } from '@/data/records/history';
import { rupiah } from '@/domain/money';
import { createBudgetFixtures, nextStart, type BudgetFixtures } from '@/test/budgetFixtures';
import { createFailingDriver } from '@/test/failingDriver';

async function createOverLimit(budgets: BudgetFixtures) {
  await budgets.addWallet('cash', 10_000_000);
  await budgets.limit('food', 2_500_000);
  await budgets.limit('entertainment', 1_000_000);
  const spend = (id: string, whole: number, key: 'food' | 'entertainment') =>
    saveRecord(
      budgets.data,
      budgets.expense({ id, amount: rupiah(whole), categoryId: budgets.category(key) }),
    );
  await spend('meals', 2_680_000, 'food');
  await spend('film', 420_000, 'entertainment');
  return spend;
}

const move = (budgets: BudgetFixtures) => budgets.move('entertainment', 'food', 180_000);

describe('moves', () => {
  let budgets: BudgetFixtures;
  let spend: Awaited<ReturnType<typeof createOverLimit>>;

  beforeEach(async () => {
    budgets = await createBudgetFixtures();
    spend = await createOverLimit(budgets);
  });

  it('ANG-10: moves the excess and keeps the total, the balance and the records', async () => {
    const records = await budgets.rows('SELECT * FROM records');

    await expect(move(budgets)).resolves.toBe(true);

    expect(await budgets.card('food')).toMatchObject({ limit: 2_680_000, percentage: 100 });
    expect(await budgets.card('entertainment')).toMatchObject({
      limit: 820_000,
      percentage: 51,
      left: 400_000,
    });
    expect((await budgets.read()).total.limit).toEqual(rupiah(3_500_000));
    expect(await budgets.rows('SELECT * FROM records')).toEqual(records);
    expect(await budgets.balanceOf('cash')).toEqual(rupiah(6_900_000));
    const [row] = await budgets.rows<{ id: string }>('SELECT id FROM limit_moves');
    expect(await listHistory(budgets.data, 'move', row!.id)).toHaveLength(1);
  });

  it('ANG-10: two fast taps move the excess one time', async () => {
    const results = await Promise.all([move(budgets), move(budgets)]);

    expect(results).toEqual([true, false]);
    expect(await budgets.rows('SELECT * FROM limit_moves')).toHaveLength(1);
  });

  it('refuses a source or an amount that is not offered', async () => {
    await expect(budgets.move('house', 'food', 180_000)).resolves.toBe(false);
    await expect(budgets.move('entertainment', 'food', 100_000)).resolves.toBe(false);
    expect(await budgets.rows('SELECT * FROM limit_moves')).toEqual([]);
  });

  it('adds a second move to the first one', async () => {
    await move(budgets);
    await spend('snack', 20_000, 'food');

    await budgets.move('entertainment', 'food', 20_000);

    expect(await budgets.card('food')).toMatchObject({ limit: 2_700_000 });
    expect(await budgets.card('entertainment')).toMatchObject({ limit: 800_000 });
    expect((await budgets.read()).marks).toEqual([]);
  });

  it('a copy has the limits from before the move', async () => {
    await move(budgets);

    await budgets.copy(nextStart);

    expect(await budgets.card('food', nextStart)).toMatchObject({ limit: 2_500_000 });
    expect(await budgets.card('entertainment', nextStart)).toMatchObject({ limit: 1_000_000 });
  });

  it('a limit that the user types after a move is the one for the copy', async () => {
    await move(budgets);

    await budgets.limit('food', 3_000_000);
    await budgets.copy(nextStart);

    expect(await budgets.card('food')).toMatchObject({ limit: 3_000_000 });
    expect(await budgets.card('entertainment')).toMatchObject({ limit: 820_000 });
    expect(await budgets.card('food', nextStart)).toMatchObject({ limit: 3_000_000 });
    expect(await budgets.card('entertainment', nextStart)).toMatchObject({ limit: 1_000_000 });
  });

  it('ANG-12: the deletion of the source keeps the moved amount of the target', async () => {
    await move(budgets);

    await budgets.remove('entertainment');
    await budgets.copy(nextStart);

    expect(await budgets.card('food')).toMatchObject({ limit: 2_680_000 });
    expect(await budgets.card('entertainment')).toBeNull();
    expect(await budgets.card('food', nextStart)).toMatchObject({ limit: 2_500_000 });
    expect(await budgets.card('entertainment', nextStart)).toBeNull();
  });
});

describe('moves with a failed write', () => {
  it('ANG-10: leaves the two limits as they were', async () => {
    const { driver, failAfter } = createFailingDriver();
    const budgets = await createBudgetFixtures(driver);
    await createOverLimit(budgets);
    const state = () =>
      Promise.all(
        ['limits', 'limit_moves', 'change_log', 'sync_outbox'].map((table) =>
          budgets.rows(`SELECT * FROM ${table}`),
        ),
      );
    const before = await state();
    let failures = 0;

    for (let calls = 0; ; calls += 1) {
      failAfter(calls);
      const isDone = await move(budgets).then(
        () => true,
        () => false,
      );
      failAfter(Infinity);
      if (isDone) break;
      failures += 1;
      expect(await state()).toEqual(before);
    }

    expect(failures).toBeGreaterThan(5);
    expect(await budgets.card('food')).toMatchObject({ limit: 2_680_000 });
  });
});
