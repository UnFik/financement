import { screen } from '@testing-library/react-native';
import { saveStartDay } from '@/data/budgets/startDay';
import { saveRefund } from '@/data/records/refunds';
import type { Sql } from '@/data/database/types';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { type BudgetFixtures } from '@/test/budgetFixtures';
import { press, startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';

const cover = 'Tutup Rp 180.000 dari Hiburan';
const confirm = 'Pindahkan Rp 180.000';

it('ANG-10: does not offer a source whose limit would be less than zero', async () => {
  const fixtures = await createBudgetApp();
  const { data, category } = fixtures;
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('entertainment', 1_000_000);
  await fixtures.limit('shopping', 100_000);
  await spend(fixtures, 'food', 2_680_000);
  await spend(fixtures, 'shopping', 200_000, parseLocalDate('2026-11-20'));
  await saveRefund(data, {
    id: 'refund',
    expenseId: 'shopping-200000',
    categoryId: category('shopping'),
    amount: rupiah(200_000),
    date: parseLocalDate('2026-12-21'),
  });
  expect(await fixtures.card('shopping')).toMatchObject({ left: 300_000 });
  await startApp(data, '/budgets');

  await press(cover);

  expect(screen.getByRole('radio', { name: /^Hiburan/ })).toBeChecked();
  expect(screen.queryByRole('radio', { name: /^Belanja Harian/ })).toBeNull();
});

const failingSecondLimit = (sql: Sql): Sql => {
  let limitChanges = 0;
  return {
    first: (source, params) => sql.first(source, params),
    all: (source, params) => sql.all(source, params),
    run: (source, params) => {
      if (source.includes('INTO limits')) {
        limitChanges += 1;
        if (limitChanges === 2) return Promise.reject(new Error('storage'));
      }
      return sql.run(source, params);
    },
  };
};

const limitRows = (fixtures: BudgetFixtures) => fixtures.rows('SELECT * FROM limits ORDER BY id');

it('ANG-10: keeps the two limits when the second limit change fails', async () => {
  const fixtures = await createBudgetApp();
  const { data } = fixtures;
  await fixtures.limit('food', 2_500_000);
  await fixtures.limit('entertainment', 1_000_000);
  await saveStartDay(data, 10);
  await spend(fixtures, 'food', 2_680_000);
  const before = await limitRows(fixtures);
  await startApp(data, '/budgets');
  await press(cover);
  const write = data.database.write.bind(data.database);
  const failing = jest
    .spyOn(data.database, 'write')
    .mockImplementationOnce((work) => write((sql) => work(failingSecondLimit(sql))));

  await press(confirm);

  expect(await screen.findByText('Belum tersimpan')).toBeOnTheScreen();
  expect(failing).toHaveBeenCalled();
  expect(await limitRows(fixtures)).toEqual(before);
  expect(await fixtures.rows('SELECT * FROM limit_moves')).toEqual([]);
  const divided = parseLocalDate('2026-12-10');
  expect((await fixtures.card('food', divided))?.limit).toBe(2_500_000);
  expect((await fixtures.card('entertainment', divided))?.limit).toBe(1_000_000);
});
