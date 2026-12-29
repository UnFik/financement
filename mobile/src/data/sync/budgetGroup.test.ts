import { randomUUID } from 'node:crypto';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { saveStartDay } from '@/data/budgets/startDay';
import type { LocalDate } from '@/domain/localDate';
import { chooseBudgetAnswer, listBudgetQuestions } from './budgetQuestions';
import {
  budgetPair,
  categoryOf,
  describeOptions,
  limitsOf,
  move,
  setLimit,
} from '@/test/sync/budgets';
import { noConnection } from '@/test/sync/network';
import { createPhone, mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

async function hiddenMove(shown: { fun: number; travel: number }) {
  const made = await budgetPair(team, shown);
  const { first, second, wallet } = made;
  for (const phone of [first, second]) phone.context.setNow('2026-12-21T10:00:00+07:00');
  await saveStartDay(first.context, 25);
  await saveStartDay(second.context, 28);
  for (const phone of [first, second]) phone.context.setNow('2026-12-26T10:00:00+07:00');
  await first.spend(wallet, 'Tiket konser', 1_180_000, {
    id: randomUUID(),
    categoryId: categoryOf(first, 'fun'),
    date: '2026-12-26' as LocalDate,
  });
  await setLimit(first, 'fun', 1_000_000);
  await setLimit(first, 'travel', 1_200_000);
  await move(first, 'travel', 180_000, 'fun');
  await mustSync(second, first, second);
  const day = (await listBudgetQuestions(first.context)).find(({ kind }) => kind === 'start_day')!;
  if (day.kind !== 'start_day') throw new Error('No start day question.');
  await chooseBudgetAnswer(first.context, {
    id: day.id,
    optionId: day.options.find(({ startDay }) => startDay === 28)!.id,
    seen: day.options.map(({ id }) => id),
  });
  await mustSync(first, second);
  return made;
}

const inNameOrder = (text: string) =>
  text.startsWith('keep ')
    ? `keep ${text
        .slice(5)
        .match(/\S+ \S+/g)!
        .sort()
        .join(' ')}`
    : text.replace(/ (this|other)$/, '');

const optionsOf = async (phone: Phone) =>
  (await listBudgetQuestions(phone.context)).map((question) => [
    question.kind,
    describeOptions(phone, question).map(inNameOrder).sort(),
  ]);

async function marksOf({ context }: Phone) {
  return (await getPeriodBudgets(context)).marks.length;
}

async function movedOf({ context }: Phone) {
  const { budgets } = await getPeriodBudgets(context);
  return budgets.reduce((sum, { use, typed }) => sum + use.limit.amount - typed.amount, 0);
}

async function select(phone: Phone, side: 'shown' | 'moved') {
  const [question] = await listBudgetQuestions(phone.context);
  if (question?.kind !== 'group') throw new Error(`${phone.name}: no group question.`);
  const seen = question.options.map(({ id }) => id);
  const wanted = side === 'shown' ? question.shownId : seen.find((id) => id !== question.shownId)!;
  const { result } = await chooseBudgetAnswer(phone.context, {
    id: question.id,
    optionId: wanted,
    seen,
  });
  expect(result).toBe('saved');
}

const sides = {
  shown: { fun: 900_000, travel: 1_100_000 },
  moved: { fun: 1_180_000, travel: 1_020_000 },
};
const questionOfSides = [
  ['group', ['keep fun 1180000 travel 1020000', 'keep fun 900000 travel 1100000']],
];

async function expectAll(phones: readonly Phone[], limits: Record<string, number>) {
  for (const phone of phones) {
    expect(await limitsOf(phone)).toEqual(limits);
    expect(await marksOf(phone)).toBe(0);
    expect(await listBudgetQuestions(phone.context)).toEqual([]);
    expect(await phone.unsent()).toBe(0);
    expect(await phone.problems()).toEqual([]);
    expect(await phone.count('sync_inbox')).toBe(0);
  }
}

it('ANG-10: asks one question for the two categories of a move', async () => {
  const { first, second } = await hiddenMove(sides.shown);

  for (const phone of [first, second]) {
    expect(await optionsOf(phone)).toEqual(questionOfSides);
    expect(await limitsOf(phone)).toEqual(sides.shown);
    expect(await marksOf(phone)).toBe(1);
  }
});

it.each(['shown', 'moved'] as const)(
  'ANG-10: shows the amounts of the %s limits after one selection',
  async (side) => {
    const { first, second } = await hiddenMove(sides.shown);

    await select(second, side);
    expect(await limitsOf(second)).toEqual(sides[side]);
    expect(await listBudgetQuestions(second.context)).toEqual([]);
    await mustSync(second, first, second);

    await expectAll([first, second], sides[side]);
  },
);

it('ANG-10: asks about equal limits when a move uses the two that are not shown', async () => {
  const { first, second } = await hiddenMove({ fun: 1_000_000, travel: 1_200_000 });

  expect(await optionsOf(first)).toEqual([
    ['group', ['keep fun 1000000 travel 1200000', 'keep fun 1180000 travel 1020000']],
  ]);
  await select(first, 'moved');
  await mustSync(first, second);
  await expectAll([first, second], sides.moved);
});

describe('a stop during a selection', () => {
  async function receive(phone: Phone, count: number) {
    let total = 0;
    team.network.on('GET /v1/copy/changes', async (_, pass) => {
      const { status, text } = await pass();
      const page = JSON.parse(text) as { changes: unknown[] };
      total = page.changes.length;
      const part = { ...page, changes: page.changes.slice(0, count), more: true };
      return { status, text: JSON.stringify(part) };
    });
    team.network.on('GET /v1/copy/changes', noConnection);
    await phone.sync();
    return total;
  }

  const waiting = [sides.shown, 1, questionOfSides] as const;
  const travelFirst = [
    { fun: 900_000, travel: 1_200_000 },
    1,
    [['group', ['keep fun 1180000 travel 1020000', 'keep fun 900000 travel 1200000']]],
  ] as const;
  const funTwins = [sides.shown, 1, [['duplicate', ['1000000', '900000']]]] as const;
  const marked = [sides.shown, 1, []] as const;
  const done = [sides.moved, 0, []] as const;
  const middle = {
    shown: [waiting, waiting, waiting, funTwins, marked],
    moved: [waiting, travelFirst, done, done, done],
  };

  it.each(['shown', 'moved'] as const)(
    'ANG-10: never shows half a move while the %s limits arrive',
    async (side) => {
      const seen: unknown[] = [];
      let total = 1;
      for (let count = 0; count < total; count += 1) {
        const { first, second } = await hiddenMove(sides.shown);
        await select(first, side);
        await mustSync(first);
        total = await receive(second, count);

        expect(await movedOf(second)).toBe(0);
        seen.push([await limitsOf(second), await marksOf(second), await optionsOf(second)]);
        await mustSync(second, first);
        await expectAll([first, second], sides[side]);
      }
      expect(seen).toEqual(middle[side]);
    },
    120_000,
  );
});

it.each(['HP A', 'HP B'])(
  'SINK-6: converges after two different selections, %s first',
  async (early) => {
    const { first, second } = await hiddenMove(sides.shown);
    await select(first, 'shown');
    await select(second, 'moved');
    const order = early === 'HP A' ? [first, second] : [second, first];
    await mustSync(order[0]!, order[1]!, order[0]!);

    const asked: string[] = [];
    for (let step = 0; step < 12; step += 1) {
      expect(await limitsOf(first)).toEqual(await limitsOf(second));
      expect(await optionsOf(first)).toEqual(await optionsOf(second));
      expect(await movedOf(first)).toBe(0);
      const [question] = await listBudgetQuestions(first.context);
      if (!question) break;
      asked.push(question.kind);
      const seen = question.options.map(({ id }) => id);
      const texts = describeOptions(first, question);
      const position = Math.max(
        0,
        texts.findIndex((text) => !text.startsWith('deleted')),
      );
      await chooseBudgetAnswer(first.context, { id: question.id, optionId: seen[position]!, seen });
      await mustSync(first, second);
    }
    expect(asked).toEqual(['limit', 'limit', 'limit', 'limit', 'group']);
    await expectAll([first, second], sides.shown);
  },
  60_000,
);

it('ANG-10: shows each side of three phones and ends after one selection', async () => {
  const { first, second, credentials, code, wallet } = await budgetPair(team, sides.shown);
  const third = await createPhone('HP C');
  await team.join(third, credentials, code);
  await mustSync(third, first, second);
  const phones = [first, second, third];
  for (const phone of phones) phone.context.setNow('2026-12-21T10:00:00+07:00');
  await saveStartDay(first.context, 25);
  await saveStartDay(second.context, 28);
  await saveStartDay(third.context, 20);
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
  await mustSync(second, first, third, second, first);
  const day = (await listBudgetQuestions(first.context)).find(({ kind }) => kind === 'start_day')!;
  if (day.kind !== 'start_day') throw new Error('No start day question.');
  await chooseBudgetAnswer(first.context, {
    id: day.id,
    optionId: day.options.find(({ startDay }) => startDay === 28)!.id,
    seen: day.options.map(({ id }) => id),
  });
  await mustSync(first, second, third);

  for (const phone of phones) expect(await optionsOf(phone)).toEqual(await optionsOf(first));
  const [question] = await listBudgetQuestions(first.context);
  if (question?.kind !== 'group') throw new Error('No group question.');
  expect(question.options).toHaveLength(4);
  await select(second, 'shown');
  const selected = await limitsOf(second);
  await mustSync(second, first, third);
  await expectAll(phones, selected);
});
