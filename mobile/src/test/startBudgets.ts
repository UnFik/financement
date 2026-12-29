import { completeIntroduction } from '@/data/settings/introduction';
import { saveRecord } from '@/data/records/recordRepository';
import type { BuiltInCategoryKey } from '@/data/types';
import { parseLocalDate, type LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createBudgetFixtures, type BudgetFixtures } from './budgetFixtures';

export async function createBudgetApp() {
  const fixtures = await createBudgetFixtures();
  await completeIntroduction(fixtures.data, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(10_000_000),
    openingDate: parseLocalDate('2026-11-01'),
  });
  return fixtures;
}

export async function spend(
  { data, expense, category }: BudgetFixtures,
  key: BuiltInCategoryKey,
  whole: number,
  date: LocalDate = parseLocalDate('2026-12-21'),
  id = `${key}-${whole}`,
) {
  await saveRecord(
    data,
    expense({ id, amount: rupiah(whole), categoryId: category(key), date, name: id }),
  );
}
