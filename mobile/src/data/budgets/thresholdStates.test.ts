import { saveRecord } from '@/data/records/recordRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import {
  createBudgetFixtures,
  currentStart,
  pastStart,
  type BudgetFixtures,
} from '@/test/budgetFixtures';
import { saveStartDay } from './startDay';
import { getThresholdStates } from './thresholdStates';

const today = parseLocalDate('2026-12-21');
const waiting = { status: 'waiting', on: null };

describe('threshold states of a category', () => {
  let budgets: BudgetFixtures;

  const spend = (id: string, whole: number, date = '2026-12-21') =>
    saveRecord(
      budgets.data,
      budgets.expense({
        id,
        amount: rupiah(whole),
        categoryId: budgets.category('entertainment'),
        date: parseLocalDate(date),
      }),
    );
  const states = (start = currentStart) =>
    getThresholdStates(budgets.data, budgets.category('entertainment'), start);

  beforeEach(async () => {
    budgets = await createBudgetFixtures();
    await budgets.addWallet('cash', 10_000_000, { openingDate: pastStart });
  });

  it('ANG-2: has no states for a category without a limit', async () => {
    expect(await states()).toBeNull();
  });

  it('ANG-2: waits when there is no row', async () => {
    await budgets.limit('entertainment', 1_000_000);

    expect(await states()).toEqual({ near: waiting, reached: waiting });
  });

  it('ANG-3: gives the day of a warning and the reason of a warning that did not show', async () => {
    await budgets.limit('entertainment', 1_000_000);
    await spend('all', 1_050_000);

    expect(await states()).toEqual({
      near: { status: 'not_sent', reason: 'same_record', on: today },
      reached: { status: 'given', on: today },
    });
  });

  it('ANG-11: waits at 100% after a move passed 80%', async () => {
    await budgets.limit('entertainment', 1_200_000);
    await budgets.limit('food', 1_000_000);
    await spend('first', 860_000);
    await saveRecord(budgets.data, budgets.expense({ amount: rupiah(1_180_000) }));
    await budgets.move('entertainment', 'food', 180_000);

    expect(await states()).toEqual({
      near: { status: 'not_sent', reason: 'limit_moved', on: today },
      reached: waiting,
    });
  });

  it('ANG-2: reads the warnings of an inherited limit under the id of its new row', async () => {
    budgets.data.setNow('2026-12-26T09:00:00+07:00');
    await budgets.limit('entertainment', 1_000_000);
    await saveStartDay(budgets.data, 25);
    await spend('after', 850_000, '2026-12-26');

    expect(await getThresholdStates(budgets.data, budgets.category('entertainment'))).toMatchObject(
      {
        near: { status: 'given' },
        reached: waiting,
      },
    );
    expect(await budgets.rows('SELECT * FROM limits')).toHaveLength(1);
  });
});
