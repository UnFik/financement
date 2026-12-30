import { randomUUID } from 'node:crypto';
import { copyLimits } from '@/data/budgets/limits';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { saveStartDay } from '@/data/budgets/startDay';
import type { LocalDate } from '@/domain/localDate';
import { money, rupiah } from '@/domain/money';
import { chooseBudgetAnswer } from './budgetQuestions';
import {
  amounts,
  answer,
  budgetPair,
  categoryOf,
  decisionCount,
  decisionsOf,
  describeOptions,
  limitsOf,
  move,
  removeLimit,
  setLimit,
  spendIn,
  syncInOrder,
  totalOf,
  names,
} from '@/test/sync/budgets';
import { noConnection } from '@/test/sync/network';
import { createPhone, mustSync, startTeam, type Phone } from '@/test/sync/phones';
import { choose, hasAmount, questionOf } from '@/test/sync/questions';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

function createRandom(seed: number) {
  let state = seed;
  const below = (limit: number) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % limit;
  };
  return { below, pick: <Item>(items: readonly Item[]) => items[below(items.length)]! };
}

const team = startTeam();
const moved = { ...amounts, food: 2_680_000, fun: 820_000 };

async function expectSame(phones: readonly Phone[], expected: Record<string, number>) {
  for (const phone of phones) expect(await limitsOf(phone)).toEqual(expected);
}

async function expectSettled(...phones: readonly Phone[]) {
  for (const phone of phones) {
    expect(await decisionsOf(phone)).toEqual([]);
    expect(await phone.unsent()).toBe(0);
    expect(await phone.problems()).toEqual([]);
    expect(await phone.count('sync_inbox')).toBe(0);
  }
}

const options = async (phone: Phone) =>
  (await decisionsOf(phone)).map((question) => describeOptions(phone, question));

async function useOf(phone: Phone, name: 'food') {
  const { budgets } = await getPeriodBudgets(phone.context);
  return budgets.find(({ category }) => category.id === categoryOf(phone, name))!.use;
}

describe('two versions of a limit', () => {
  it('SINK-5: keeps two different amounts and uses the first one of the server', async () => {
    const { first, second } = await budgetPair(team);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await syncInOrder(second, first);

    await expectSame([first, second], { ...amounts, food: 2_300_000 });
    expect(await options(first)).toEqual([['2300000 other', '3000000 this']]);
    const [question] = await decisionsOf(first);
    expect(question).toMatchObject({ kind: 'limit', categoryId: categoryOf(first, 'food') });
    expect(await useOf(first, 'food')).toMatchObject({ used: money(rupiah(2_680_000).amount) });
    expect(await answer(first, '3000000')).toMatchObject({ result: 'saved' });
    await mustSync(first, second);

    await expectSame([first, second], { ...amounts, food: 3_000_000 });
    await expectSettled(first, second);
  });

  it('ANG-9: makes one limit from two new limits of one category', async () => {
    const { fun, ...limits } = amounts;
    const { first, second } = await budgetPair(team, limits);
    await setLimit(first, 'fun', 1_000_000);
    await setLimit(second, 'fun', 800_000);
    await syncInOrder(first, second);

    await expectSame([first, second], amounts);
    expect(await options(second)).toEqual([['1000000 other', '800000 this']]);
    await answer(second, '800000');
    await mustSync(second, first);

    await expectSame([first, second], { ...amounts, fun: 800_000 });
    await expectSettled(first, second);
  });

  it('SINK-5: does not ask for the same copy on two phones', async () => {
    const { first, second } = await budgetPair(team);
    for (const { context } of [first, second]) {
      const { next } = await getPeriodBudgets(context);
      context.setNow(`${next.start}T12:00:00+07:00`);
      await copyLimits(context, next.start);
    }
    await syncInOrder(second, first);

    await expectSame([first, second], amounts);
    expect(await totalOf(first)).toBe(6_500_000);
    await expectSettled(first, second);
  });

  it('SINK-5: does not ask for changes of different limits', async () => {
    const { first, second } = await budgetPair(team);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'shop', 2_000_000);
    await syncInOrder(first, second);

    await expectSame([first, second], { ...amounts, food: 3_000_000, shop: 2_000_000 });
    await expectSettled(first, second);
  });

  it.each(['the deletion', 'the change'] as const)(
    'SINK-6: asks to keep or delete when %s connects first',
    async (early) => {
      const { first, second } = await budgetPair(team);
      await removeLimit(first, 'fun');
      await setLimit(second, 'fun', 1_200_000);
      await syncInOrder(
        ...((early === 'the deletion' ? [first, second] : [second, first]) as [Phone, Phone]),
      );

      await expectSame([first, second], { ...amounts, fun: 1_200_000 });
      expect((await options(first))[0]?.sort()).toEqual(['1200000 other', 'deleted this']);
      await answer(first, 'deleted');
      await mustSync(first, second);

      const { fun, ...left } = amounts;
      await expectSame([first, second], left);
      await expectSettled(first, second);
    },
  );

  it('SINK-5: counts a record and a limit as two decisions', async () => {
    const { first, second, wallet } = await budgetPair(team);
    const coffee = await first.spend(wallet, 'Kopi', 20_000);
    await mustSync(first, second);
    await first.change(coffee, 25_000);
    await second.change(coffee, 30_000);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await syncInOrder(first, second);

    expect(await decisionCount(first)).toBe(2);
    expect(await decisionCount(second)).toBe(2);
    expect((await questionOf(first, coffee)).item.type).toBe('record');
    await choose(first, coffee, hasAmount(30_000));
    await answer(first, '3000000');
    await mustSync(first, second);

    expect(await decisionCount(second)).toBe(0);
  });

  it('SINK-5: changes nothing for an answer to old versions', async () => {
    const { first, second } = await budgetPair(team);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await syncInOrder(first, second);
    const [question] = await decisionsOf(first);
    await answer(second, '2300000');
    await mustSync(second, first);
    const seen = question!.options.map(({ id }) => id);

    const result = await chooseBudgetAnswer(first.context, {
      id: question!.id,
      optionId: seen[0]!,
      seen,
    });

    expect(result).toEqual({ result: 'changed', warnings: [] });
    await expectSame([first, second], { ...amounts, food: 2_300_000 });
  });
});

describe('a move on two phones', () => {
  it('ANG-10: shows the two limits of a move together after a part of the data', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await mustSync(first);
    team.network.on('GET /v1/copy/changes', noConnection);
    await second.sync();

    expect([amounts, moved]).toContainEqual(await limitsOf(second));
    await mustSync(second);
    await expectSame([first, second], moved);
    await expectSettled(first, second);
  });

  it('SINK-5: keeps a move that waits for a source which changed first', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await setLimit(second, 'fun', 900_000);
    await syncInOrder(second, first);

    await expectSame([first, second], { ...amounts, fun: 900_000 });
    expect(await options(second)).toEqual([['move fun', 'keep fun 900000']]);
    expect(await decisionCount(second)).toBe(1);
    await answer(second, 'move');
    await mustSync(second, first);

    await expectSame([first, second], moved);
    await expectSettled(first, second);
  });

  it('SINK-5: counts a move that came before the change of its source', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await setLimit(second, 'fun', 900_000);
    await syncInOrder(first, second);

    await expectSame([first, second], moved);
    expect(await options(first)).toEqual([['move fun', 'keep fun 900000']]);
    await answer(first, 'keep');
    await mustSync(first, second);

    await expectSame([first, second], { ...amounts, fun: 900_000 });
    await expectSettled(first, second);
  });

  it('SINK-5: does not add two moves for the same excess', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await move(second, 'travel');
    await syncInOrder(second, first);

    const shown = { ...amounts, food: 2_680_000, travel: 1_020_000 };
    await expectSame([first, second], shown);
    expect(await options(first)).toEqual([['move fun', 'move travel']]);
    expect(await totalOf(first)).toBe(6_500_000);
    await answer(first, 'move fun');
    await mustSync(first, second);

    await expectSame([first, second], moved);
    expect(await totalOf(second)).toBe(6_500_000);
    await expectSettled(first, second);
  });

  it('SINK-5: makes one move from the same move on two phones', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await move(second, 'fun');
    await syncInOrder(first, second);

    await expectSame([first, second], moved);
    for (const phone of [first, second]) expect(await phone.count('limit_moves')).toBe(1);
    await expectSettled(first, second);
  });

  it('SINK-5: keeps a move and a later expense of the source', async () => {
    const { first, second, wallet } = await budgetPair(team);
    await move(first, 'shop');
    await spendIn(second, wallet, 'shop', 1_648_000);
    await syncInOrder(first, second);

    await expectSame([first, second], { ...amounts, food: 2_680_000, shop: 1_620_000 });
    await expectSettled(first, second);
  });

  it.each(['first', 'second'] as const)(
    'ANG-10: keeps the move of two different answers when the %s phone connects first',
    async (early) => {
      const { first, second } = await budgetPair(team);
      await move(first, 'fun');
      await setLimit(second, 'fun', 900_000);
      await syncInOrder(second, first);
      await answer(first, 'move');
      await answer(second, 'keep');
      await syncInOrder(
        ...((early === 'first' ? [first, second] : [second, first]) as [Phone, Phone]),
      );

      await expectSame([first, second], moved);
      await expectSettled(first, second);
    },
  );

  it('SINK-5: gives one answer for two different selections of a source', async () => {
    const { first, second } = await budgetPair(team);
    await move(first, 'fun');
    await move(second, 'travel');
    await syncInOrder(second, first);
    await answer(first, 'move fun');
    await answer(second, 'move travel');
    await syncInOrder(first, second);

    expect(await limitsOf(second)).toEqual(await limitsOf(first));
    expect(await totalOf(first)).toBe(6_500_000);
    await expectSame([first, second], await limitsOf(first));
    expect(await decisionCount(first)).toBe(1);
    const [question] = await options(first);
    await answer(first, question![0]!);
    await mustSync(first, second);
    expect(await limitsOf(second)).toEqual(await limitsOf(first));
    await expectSettled(first, second);
  });
});

describe('three phones with moves and typed limits', () => {
  async function threePhones() {
    const { first, second, credentials, code, wallet } = await budgetPair(team);
    const third = await createPhone('HP C');
    await team.join(third, credentials, code);
    await mustSync(third, first, second);
    return { phones: [first, second, third], wallet };
  }

  async function randomSteps(phones: readonly Phone[], seed: number) {
    const random = createRandom(seed);
    for (let step = 0; step < 18; step += 1) {
      const phone = random.pick(phones);
      const shown = await limitsOf(phone);
      const kind = random.below(6);
      const source = random.pick(names.filter((name) => name !== 'food'));
      const excess = 2_680_000 - (shown.food ?? 0);
      if (kind < 2 && excess > 0 && (shown[source] ?? 0) >= excess) {
        await move(phone, source, excess).catch(() => undefined);
      } else if (kind === 2) {
        await setLimit(phone, random.pick(names), 100_000 * (5 + random.below(30)));
      } else if (kind === 3) {
        const [question] = await decisionsOf(phone);
        if (question) {
          const text = describeOptions(phone, question);
          await answer(phone, random.pick(text));
        }
      } else await mustSync(phone);
    }
    await mustSync(...phones, ...phones);
  }

  async function expectEqualPhones([first, ...others]: readonly Phone[]) {
    for (const phone of others) {
      expect(await limitsOf(phone)).toEqual(await limitsOf(first!));
      expect(await options(phone)).toHaveLength((await options(first!)).length);
      expect(await phone.problems()).toEqual([]);
    }
  }

  it.each([1, 2, 3])(
    'SINK-5: gives the same limits and marks on three phones for the random order %i',
    async (seed) => {
      const { phones } = await threePhones();
      await randomSteps(phones, seed);

      await expectEqualPhones(phones);
    },
    60_000,
  );

  it.each([1, 2, 3, 4, 5, 6])(
    'ANG-10: ends each question when the sources already had a move, for the random order %i',
    async (seed) => {
      const { phones, wallet } = await threePhones();
      const [first] = phones as [Phone, Phone, Phone];
      await spendIn(first, wallet, 'travel', 1_300_000);
      await move(first, 'fun', 100_000, 'travel');
      await mustSync(...phones, ...phones);
      expect(await limitsOf(first)).toMatchObject({ fun: 900_000, travel: 1_300_000 });
      await randomSteps(phones, seed);
      await expectEqualPhones(phones);
      for (let count = 0; count < 20; count += 1) {
        const [question] = await decisionsOf(first);
        if (!question) break;
        const texts = describeOptions(first, question);
        await answer(first, texts[(seed + count) % texts.length]!);
        await mustSync(...phones, ...phones);
      }

      await expectEqualPhones(phones);
      await expectSettled(...phones);
    },
    60_000,
  );

  it.each(['the first move', 'the second move'] as const)(
    'ANG-10: keeps the same total limit after a repair and a restore, with %s sent again first',
    async (early) => {
      const { phones } = await threePhones();
      const [first, second, third] = phones as [Phone, Phone, Phone];
      await team.server.makeBackup();
      await move(first, 'fun');
      await move(second, 'travel');
      await setLimit(second, 'shop', 1_900_000);
      await mustSync(second, first, third, second);
      await team.server.restore();
      await mustSync(third);
      const order = early === 'the first move' ? [first, second] : [second, first];
      await mustSync(...order, third, ...order);

      await expectEqualPhones(phones);
      for (const phone of phones) expect(await totalOf(phone)).toBe(6_600_000);
      await answer(first, 'move');
      await mustSync(first, second, third);
      await expectEqualPhones(phones);
      expect(await totalOf(third)).toBe(6_600_000);
      expect(await options(third)).toEqual([]);
    },
  );
});

describe('random steps with two limits of a category and a move', () => {
  async function twinPhones() {
    const limits = { fun: 900_000, travel: 1_100_000 };
    const { first, second, credentials, code, wallet } = await budgetPair(team, limits);
    const third = await createPhone('HP C');
    await team.join(third, credentials, code);
    await mustSync(third, first, second);
    const phones = [first, second, third];
    for (const phone of phones) phone.context.setNow('2026-12-21T10:00:00+07:00');
    for (const [index, phone] of phones.entries()) {
      await saveStartDay(phone.context, [25, 28, 20][index]!);
    }
    for (const phone of phones) phone.context.setNow('2026-12-26T10:00:00+07:00');
    await first.spend(wallet, 'Tiket konser', 1_180_000, {
      id: randomUUID(),
      categoryId: categoryOf(first, 'fun'),
      date: '2026-12-26' as LocalDate,
    });
    await setLimit(first, 'fun', 1_000_000);
    await setLimit(first, 'travel', 1_200_000);
    await move(first, 'travel', 180_000, 'fun');
    await setLimit(third, 'fun', 950_000);
    await setLimit(third, 'travel', 1_150_000);
    await mustSync(second, first, third, second, first, second, third);
    return phones;
  }

  async function expectNoHalfMove({ context }: Phone) {
    const { budgets } = await getPeriodBudgets(context);
    const changes = budgets.map(({ use, typed }) => use.limit.amount - typed.amount);
    expect(changes.reduce((sum, change) => sum + change, 0)).toBe(0);
  }

  async function answerOne(phone: Phone, below: (limit: number) => number) {
    const [question] = await decisionsOf(phone);
    if (!question) return false;
    const texts = describeOptions(phone, question);
    await answer(phone, texts[below(texts.length)]!);
    return true;
  }

  it.each([1, 2, 3, 4])(
    'ANG-10: converges and ends each question for the random order %i',
    async (seed) => {
      const phones = await twinPhones();
      const random = createRandom(seed);
      let isTyped = false;
      for (let step = 0; step < 18; step += 1) {
        const phone = random.pick(phones);
        const kind = random.below(5);
        if (kind === 0) {
          await move(phone, 'travel', 180_000, 'fun').catch(() => undefined);
        } else if (kind === 1) {
          isTyped = true;
          await setLimit(phone, random.pick(['fun', 'travel']), 100_000 * (9 + random.below(5)));
        } else if (kind < 4) await answerOne(phone, random.below);
        else await mustSync(phone);
        if (!isTyped) await expectNoHalfMove(phone);
      }
      await mustSync(...phones, ...phones);
      for (let count = 0; count < 20; count += 1) {
        if (!(await answerOne(phones[0]!, random.below))) break;
        await mustSync(...phones, ...phones);
      }

      for (const phone of phones) {
        expect(await limitsOf(phone)).toEqual(await limitsOf(phones[0]!));
      }
      await expectSettled(...phones);
    },
    60_000,
  );
});
