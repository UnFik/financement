import { screen } from '@testing-library/react-native';
import { listBudgetRecords } from '@/data/budgets/periodBudgets';
import { saveRefund } from '@/data/records/refunds';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { currentStart } from '@/test/budgetFixtures';
import { startApp } from '@/test/startApp';
import { createBudgetApp, spend } from '@/test/startBudgets';
import { budgetDays } from './budgetDays';

async function createFixtures() {
  const fixtures = await createBudgetApp();
  const { data, category } = fixtures;
  await spend(fixtures, 'entertainment', 420_000);
  await spend(fixtures, 'entertainment', 100_000);
  await saveRefund(data, {
    id: 'refund',
    expenseId: 'entertainment-420000',
    categoryId: category('entertainment'),
    amount: rupiah(20_000),
    date: parseLocalDate('2026-12-21'),
  });
  await data.database.run(
    `INSERT INTO bills (id, terms, made_category, created_at, updated_at)
     VALUES ('bill', '[{"from":"2026-12","first":"2026-12","day":20,"kind":"monthly","name":"Sewa","is_changing":false,"amount":100,"category_id":null,"adds_to_limit":false,"reminder":null}]', 0, 1, 1)`,
  );
  await data.database.run(
    `INSERT INTO bill_payments (id, bill_id, due_key, record_id, known, created_at, is_counted)
     VALUES ('payment', 'bill', '2026-12', 'entertainment-100000', '[]', 1, 0)`,
  );
  return fixtures;
}

it('keeps a payment that does not count out of the used amount of a new limit', async () => {
  const fixtures = await createFixtures();

  await startApp(
    fixtures.data,
    `/budgets/limit?category=${fixtures.category('entertainment')}&period=2026-12-01`,
  );

  expect(await screen.findByText('Sudah terpakai Rp 400.000 periode ini.')).toBeOnTheScreen();
});

it('keeps a payment that does not count in its day, but not in the total of the day', async () => {
  const fixtures = await createFixtures();
  const records = await listBudgetRecords(
    fixtures.data,
    fixtures.category('entertainment'),
    currentStart,
  );

  const days = budgetDays(records);

  const rows = days.flatMap(({ data }) => data);
  expect(rows).toHaveLength(3);
  expect(days.reduce((sum, { total }) => sum + total.amount, 0)).toBe(-40_000_000);
});
