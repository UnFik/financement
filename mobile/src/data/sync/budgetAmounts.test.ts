import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { rupiah } from '@/domain/money';
import { budgetPair, categoryOf, spendIn } from '@/test/sync/budgets';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();
const whole = (amount: number) => amount / rupiah(1).amount;

async function shopOf(phone: Phone) {
  const { budgets } = await getPeriodBudgets(phone.context);
  const { use } = budgets.find(({ category }) => category.id === categoryOf(phone, 'shop'))!;
  return { used: whole(use.used.amount), limit: whole(use.limit.amount) };
}

it('SINK-3: counts the offline expenses of the two phones', async () => {
  const { first, second, wallet } = await budgetPair(team, { shop: 1_000_000 });
  for (let count = 0; count < 10; count += 1) await spendIn(first, wallet, 'shop', 10_000);
  for (let count = 0; count < 5; count += 1) await spendIn(second, wallet, 'shop', 20_000);
  await mustSync(second, first, second);
  for (const phone of [first, second]) {
    expect(await shopOf(phone)).toEqual({ used: 200_000, limit: 1_000_000 });
  }
  expect(await second.count("records WHERE name LIKE 'Belanja shop%'")).toBe(15);
});

it('SINK-4: sends nothing back when only the used amount changes', async () => {
  const { first, second, wallet } = await budgetPair(team, { shop: 1_000_000 });
  await spendIn(first, wallet, 'shop', 30_000);
  await mustSync(first, second);
  expect((await shopOf(second)).used).toBe(30_000);
  expect(await second.unsent()).toBe(0);
});
