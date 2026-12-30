import { chooseBudgetAnswer } from '@/data/sync/budgetQuestions';
import {
  budgetPair,
  categoryOf,
  decisionsOf,
  limitsOf,
  move,
  spendIn,
  syncInOrder,
  type Name,
} from '@/test/sync/budgets';
import { startTeam } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const before = { food: 2_500_000, fun: 1_000_000, travel: 1_200_000, shop: 1_800_000 };
const both = { ...before, food: 2_780_000, fun: 820_000, travel: 1_100_000 };
const single = { ...before, food: 2_680_000, shop: 1_620_000 };
const fromFun = { ...before, food: 2_680_000, fun: 820_000 };
const fromTravel = { ...before, food: 2_600_000, travel: 1_100_000 };

async function threeMoves() {
  const phones = await budgetPair(team);
  await move(phones.first, 'fun', 180_000);
  await spendIn(phones.first, phones.wallet, 'food', 100_000);
  await move(phones.first, 'travel', 100_000);
  await move(phones.second, 'shop', 180_000);
  return phones;
}

describe('one phone makes two of the moves', () => {
  it.each([
    ['used:', both],
    ['fun', fromFun],
    ['travel', fromTravel],
    ['shop', single],
  ])('SINK-5: the two moves arrive first, selection %s', async (wanted, expected) => {
    const { first, second } = await threeMoves();
    await syncInOrder(first, second);
    await expectSelection({ first, second }, wanted, expected, both);
  });

  it.each([
    ['shop', single],
    ['fun', fromFun],
    ['travel', fromTravel],
  ])('SINK-5: the single move arrives first, selection %s', async (wanted, expected) => {
    const { first, second } = await threeMoves();
    await syncInOrder(second, first);
    await expectSelection({ first, second }, wanted, expected, single);
  });
});

type Pair = Pick<Awaited<ReturnType<typeof threeMoves>>, 'first' | 'second'>;

async function expectSelection(
  { first, second }: Pair,
  wanted: string,
  expected: typeof before,
  used: typeof before,
) {
  expect(await limitsOf(first)).toEqual(used);
  expect(await limitsOf(second)).toEqual(used);
  const [question] = await decisionsOf(second);
  if (question?.kind !== 'move') throw new Error('No question about a move.');
  expect(question.phoneCount).toBe(2);
  const chosen = question.options.find((option) =>
    wanted === 'used:'
      ? option.id.startsWith(wanted)
      : 'sourceCategoryId' in option &&
        option.sourceCategoryId === categoryOf(second, wanted as Name),
  )!;
  const seen = question.options.map(({ id }) => id);
  const { result } = await chooseBudgetAnswer(second.context, {
    id: question.id,
    optionId: chosen.id,
    seen,
  });
  expect(result).toBe('saved');
  await syncInOrder(second, first);
  expect(await limitsOf(first)).toEqual(expected);
  expect(await limitsOf(second)).toEqual(expected);
  expect(await decisionsOf(first)).toEqual([]);
  expect(await decisionsOf(second)).toEqual([]);
}
