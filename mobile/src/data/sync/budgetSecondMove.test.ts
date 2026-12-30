import {
  answer,
  budgetPair,
  decisionCount,
  decisionsOf,
  describeOptions,
  limitsOf,
  move,
  setLimit,
  syncInOrder,
  totalOf,
  type Name,
} from '@/test/sync/budgets';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const optionsOf = async (phone: Phone) =>
  (await decisionsOf(phone)).map((question) => describeOptions(phone, question));

async function waitingMove() {
  const made = await budgetPair(team);
  const { first, second } = made;
  await move(first, 'fun');
  await setLimit(second, 'fun', 900_000);
  await syncInOrder(second, first);
  expect(await optionsOf(first)).toEqual([['move fun', 'keep fun 900000']]);
  return made;
}

it.each<[Name, number, number]>([
  ['fun', 720_000, 1_200_000],
  ['travel', 900_000, 1_020_000],
])(
  'SINK-5: a second move from %s replaces the waiting move of the same excess',
  async (source, fun, travel) => {
    const { first, second } = await waitingMove();
    const total = await totalOf(first);

    await move(first, source);
    expect(await optionsOf(first)).toEqual([]);
    await syncInOrder(first, second);

    for (const phone of [first, second]) {
      expect(await limitsOf(phone)).toMatchObject({ food: 2_680_000, fun, travel });
      expect(await totalOf(phone)).toBe(total);
      expect(await decisionCount(phone)).toBe(0);
    }
  },
);

it('SINK-5: the replaced move stays out after an answer about it on the other phone', async () => {
  const { first, second } = await waitingMove();

  await mustSync(second);
  await answer(second, 'move fun');
  await move(first, 'fun');
  await mustSync(second, first, second);

  for (const phone of [first, second]) {
    expect(await limitsOf(phone)).toMatchObject({ food: 2_680_000, fun: 720_000 });
    expect(await optionsOf(phone)).toEqual([]);
  }
});
