import {
  answer,
  decisionCount,
  decisionsOf,
  describeOptions,
  limitsOf,
  move,
  setLimit,
  spendIn,
  syncInOrder,
  type Name,
} from '@/test/sync/budgets';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

type Amounts = Partial<Record<Name, number>>;

interface Case {
  readonly name: string;
  readonly limits: Amounts;
  readonly known: { from: Name; to: Name; value: number };
  readonly spent: Amounts;
  readonly later?: Amounts;
  readonly waiting: { from: Name; value: number };
  readonly typed: { name: Name; value: number };
  readonly moved: Amounts;
  readonly changed: Amounts;
}

const cases: Case[] = [
  {
    name: 'the source, with the amounts of QA-25',
    limits: { food: 135_000, travel: 200_000, shop: 100_000 },
    known: { from: 'travel', to: 'shop', value: 8_000 },
    spent: { shop: 108_000, food: 141_000 },
    waiting: { from: 'travel', value: 6_000 },
    typed: { name: 'travel', value: 170_000 },
    moved: { food: 141_000, travel: 186_000, shop: 108_000 },
    changed: { food: 135_000, travel: 170_000, shop: 108_000 },
  },
  {
    name: 'the source',
    limits: { food: 2_500_000, fun: 1_000_000, travel: 1_200_000 },
    known: { from: 'fun', to: 'travel', value: 100_000 },
    spent: { travel: 1_300_000, food: 2_680_000 },
    waiting: { from: 'fun', value: 180_000 },
    typed: { name: 'fun', value: 800_000 },
    moved: { food: 2_680_000, fun: 720_000, travel: 1_300_000 },
    changed: { food: 2_500_000, fun: 800_000, travel: 1_300_000 },
  },
  {
    name: 'the target',
    limits: { food: 2_500_000, fun: 1_000_000, travel: 1_200_000 },
    known: { from: 'fun', to: 'food', value: 100_000 },
    spent: { food: 2_600_000 },
    later: { food: 80_000 },
    waiting: { from: 'travel', value: 80_000 },
    typed: { name: 'food', value: 2_300_000 },
    moved: { food: 2_680_000, fun: 900_000, travel: 1_120_000 },
    changed: { food: 2_300_000, fun: 900_000, travel: 1_200_000 },
  },
];

async function prepare({ limits, known, spent, later = {}, waiting, typed }: Case) {
  const { first, second } = await team.pair();
  const wallet = await first.addWallet('Tunai', 20_000_000);
  for (const [name, value] of Object.entries(limits)) await setLimit(first, name as Name, value);
  for (const [name, value] of Object.entries(spent)) {
    await spendIn(first, wallet, name as Name, value);
  }
  await move(first, known.from, known.value, known.to);
  for (const [name, value] of Object.entries(later)) {
    await spendIn(first, wallet, name as Name, value);
  }
  await mustSync(first, second);
  await move(first, waiting.from, waiting.value);
  await setLimit(second, typed.name, typed.value);
  return { first, second };
}

async function statesOf(phone: Phone) {
  const [question] = await decisionsOf(phone);
  return describeOptions(phone, question!).map((text) => text.split(' ').slice(0, 1)[0]);
}

async function expectBoth(phones: readonly Phone[], limits: Amounts) {
  for (const phone of phones) expect(await limitsOf(phone)).toEqual(limits);
}

describe.each(cases)('a move when $name already had a move', (data) => {
  it.each(['move', 'keep'])(
    'ANG-10: uses the move that arrives first, then the selection %s',
    async (selected) => {
      const { first, second } = await prepare(data);

      await syncInOrder(first, second);
      await expectBoth([first, second], data.moved);
      for (const phone of [first, second]) {
        expect(await statesOf(phone)).toEqual(['move', 'keep']);
      }

      await answer(second, selected);
      await mustSync(second, first);
      await expectBoth([first, second], selected === 'move' ? data.moved : data.changed);
      for (const phone of [first, second]) expect(await decisionCount(phone)).toBe(0);
    },
  );

  it.each(['move', 'keep'])(
    'SINK-5: uses the change that arrives first, then the selection %s',
    async (selected) => {
      const { first, second } = await prepare(data);

      await syncInOrder(second, first);
      await expectBoth([first, second], data.changed);
      for (const phone of [first, second]) {
        expect(await statesOf(phone)).toEqual(['move', 'keep']);
      }

      await answer(first, selected);
      await mustSync(first, second);
      await expectBoth([first, second], selected === 'move' ? data.moved : data.changed);
      for (const phone of [first, second]) expect(await decisionCount(phone)).toBe(0);
    },
  );
});
