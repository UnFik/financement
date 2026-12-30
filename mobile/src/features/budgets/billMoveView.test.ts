import { saveBill } from '@/data/bills/bills';
import { builtInIcons } from '@/data/categories/builtInCategories';
import { saveRecord } from '@/data/records/recordRepository';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createBudgetFixtures } from '@/test/budgetFixtures';
import { coverOffer, sourceOffer } from './moveView';

it('TAG-11: offers no move and no note for a category over a limit from bills only', async () => {
  const { data, addWallet, category, expense, limit, read } = await createBudgetFixtures();
  await addWallet('bank', 5_000_000, { type: 'bank' });
  data.setNow('2026-12-01');
  await saveBill(
    data,
    {
      id: 'listrik',
      name: 'Listrik',
      isChanging: false,
      amount: rupiah(485_000),
      budget: { type: 'existing', categoryId: category('house') },
      addsToLimit: false,
      reminder: null,
      schedule: { kind: 'monthly', day: 19 },
      payments: null,
    },
    builtInIcons,
  );
  await limit('food', 2_000_000);
  await saveRecord(
    data,
    expense({
      walletId: 'bank',
      categoryId: category('house'),
      amount: rupiah(525_000),
      date: parseLocalDate('2026-12-01'),
    }),
  );

  const { budgets } = await read();

  expect(sourceOffer(budgets, category('house'))).toBeNull();
  expect(coverOffer(budgets)).toEqual({ offer: null, largest: null });
});
