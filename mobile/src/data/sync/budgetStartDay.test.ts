import { randomUUID } from 'node:crypto';
import { saveLimit } from '@/data/budgets/limits';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { readPlan } from '@/data/budgets/rows';
import { getStartDay, saveStartDay } from '@/data/budgets/startDay';
import { addDays, type LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { periodAt } from '@/domain/period';
import { getSyncStatus } from './status';
import {
  chooseBudgetAnswer,
  listBudgetQuestions,
  type BudgetQuestion,
  type KeptLimitsOption,
  type VersionOption,
} from './budgetQuestions';
import { budgetPair, categoryOf, limitsOf, move, setLimit, totalOf } from '@/test/sync/budgets';
import { mustSync, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const at = (day: string, ...phones: readonly Phone[]) => {
  for (const phone of phones) phone.context.setNow(`${day}T10:00:00+07:00`);
};

async function pair(limits: Parameters<typeof budgetPair>[1] = {}) {
  const made = await budgetPair(team, limits);
  at('2026-12-21', made.first, made.second);
  return made;
}

async function periodsOf({ context }: Phone) {
  const { current, next } = await getPeriodBudgets(context);
  return [current, next].map(({ start, end }) => `${start} ${end}`);
}

const kindsOf = async ({ context }: Phone) =>
  (await listBudgetQuestions(context)).map(({ kind }) => kind);

async function expectOneDayOnePeriod({ context }: Phone) {
  const { changes } = await readPlan(context.database);
  let period = periodAt('2026-10-01' as LocalDate, changes);
  for (let day = period.start; day <= '2027-04-30'; day = addDays(day, 1)) {
    if (day > period.end) {
      const next = periodAt(day, changes);
      expect(next.start).toBe(day);
      period = next;
    }
    expect(periodAt(day, changes)).toEqual(period);
  }
}

const datesOf = ({ context }: Phone) =>
  context.database.all('SELECT id, local_date FROM records ORDER BY id');

async function choose(
  phone: Phone,
  kind: BudgetQuestion['kind'],
  isWanted: (option: object) => boolean,
) {
  const questions = await listBudgetQuestions(phone.context);
  const question = questions.find((it) => it.kind === kind);
  if (!question) throw new Error(`${phone.name}: no ${kind} question.`);
  const options: readonly { readonly id: string }[] = question.options;
  return chooseBudgetAnswer(phone.context, {
    id: question.id,
    optionId: options.find(isWanted)!.id,
    seen: options.map(({ id }) => id),
  });
}

async function answerLimits(phone: Phone, isKept: (limitAmount: number) => boolean) {
  for (const question of await listBudgetQuestions(phone.context)) {
    if (question.kind !== 'limit') continue;
    const present = question.options.find(({ isDeleted }) => !isDeleted)!;
    const gone = question.options.find(({ isDeleted }) => isDeleted)!;
    const { id } = isKept(present.amount.amount) ? present : gone;
    const seen = question.options.map((option) => option.id);
    await chooseBudgetAnswer(phone.context, { id: question.id, optionId: id, seen });
  }
}

const selectDay = (phone: Phone, day: number) =>
  choose(phone, 'start_day', (option) => 'startDay' in option && option.startDay === day);

const selectLimit = (phone: Phone, amount: number) =>
  choose(
    phone,
    'duplicate',
    (option) => (option as VersionOption).amount.amount === rupiah(amount).amount,
  );

describe('two versions of the start day', () => {
  it('SINK-5: uses the first day of the server with all its periods until the selection', async () => {
    const { first, second } = await pair();
    const dates = await datesOf(first);
    await saveStartDay(first.context, 25);
    await saveStartDay(second.context, 28);
    await mustSync(second, first, second);

    for (const phone of [first, second]) {
      expect(await periodsOf(phone)).toEqual(['2026-12-01 2026-12-27', '2026-12-28 2027-01-27']);
      expect(await kindsOf(phone)).toEqual(['start_day']);
      expect((await getSyncStatus(phone.context)).budgetQuestions).toHaveLength(1);
      await expectOneDayOnePeriod(phone);
    }
    const [question] = await listBudgetQuestions(first.context);
    expect(question).toMatchObject({
      options: [
        { startDay: 28, isThisPhone: false },
        { startDay: 25, isThisPhone: true },
      ],
    });

    expect(await selectDay(first, 25)).toMatchObject({ result: 'saved' });
    await mustSync(first, second);

    for (const phone of [first, second]) {
      expect(await periodsOf(phone)).toEqual(['2026-12-01 2026-12-24', '2026-12-25 2027-01-24']);
      expect(await listBudgetQuestions(phone.context)).toEqual([]);
      expect(await phone.unsent()).toBe(0);
      expect(await phone.problems()).toEqual([]);
      expect(await datesOf(phone)).toEqual(dates);
      await expectOneDayOnePeriod(phone);
    }
  });

  it.each([
    ['on the same date', '2026-12-21'],
    ['on two dates', '2026-12-23'],
  ])('SINK-5: does not ask about the same day changed %s', async (_, secondDate) => {
    const { first, second } = await pair();
    await saveStartDay(first.context, 25);
    at(secondDate, second);
    await saveStartDay(second.context, 25);
    await mustSync(first, second, first);

    for (const phone of [first, second]) {
      expect(await getStartDay(phone.context)).toBe(25);
      expect(await listBudgetQuestions(phone.context)).toEqual([]);
      await expectOneDayOnePeriod(phone);
    }
    expect(await readPlan(second.context.database)).toEqual(await readPlan(first.context.database));
  });

  it('R-2.3: gives the day of one phone to a phone that did not change it', async () => {
    const { first, second } = await pair();
    await saveStartDay(second.context, 25);
    await mustSync(second, first);

    expect(await getStartDay(first.context)).toBe(25);
    expect(await listBudgetQuestions(first.context)).toEqual([]);
    await expectOneDayOnePeriod(first);
  });

  it('SINK-5: puts an offline limit into the period with the first day of the old one', async () => {
    const { first, second } = await pair();
    await saveStartDay(first.context, 25);
    await setLimit(second, 'shop', 500_000);
    await mustSync(first, second, first);

    for (const phone of [first, second]) {
      at('2026-12-21', phone);
      expect((await periodsOf(phone))[0]).toBe('2026-12-01 2026-12-24');
      expect(await limitsOf(phone)).toEqual({ shop: 500_000 });
      expect(await listBudgetQuestions(phone.context)).toEqual([]);
    }
  });
});

const nextFun = async ({ context }: Phone, phone: Phone, amount: number) => {
  const { next } = await getPeriodBudgets(context);
  await saveLimit(context, {
    categoryId: categoryOf(phone, 'fun'),
    periodStart: next.start,
    amount: rupiah(amount),
  });
};

async function twoPreparedLimits(amount: number) {
  const made = await pair();
  const { first, second } = made;
  await saveStartDay(first.context, 25);
  await saveStartDay(second.context, 28);
  await nextFun(first, first, amount);
  await nextFun(second, second, 1_000_000);
  await mustSync(second, first, second);
  return made;
}

async function nextLimits({ context }: Phone) {
  const { next } = await getPeriodBudgets(context);
  const found = await getPeriodBudgets(context, next.start);
  return {
    amounts: found.budgets.map(({ use }) => use.limit.amount),
    duplicates: found.duplicates.length,
  };
}

describe('two limits of one category in one period', () => {
  it('ANG-9: uses the first one of the server until the user selects the other one', async () => {
    const { first, second } = await twoPreparedLimits(800_000);
    for (const phone of [first, second]) {
      expect(await nextLimits(phone)).toEqual({
        amounts: [rupiah(1_000_000).amount],
        duplicates: 1,
      });
      expect(await kindsOf(phone)).toEqual(['start_day', 'duplicate']);
    }

    const chosen = await selectLimit(first, 800_000);
    expect(chosen).toMatchObject({ result: 'saved' });
    await mustSync(first, second);

    for (const phone of [first, second]) {
      expect(await nextLimits(phone)).toEqual({
        amounts: [rupiah(800_000).amount],
        duplicates: 0,
      });
      expect(await kindsOf(phone)).toEqual(['start_day']);
      expect(await phone.problems()).toEqual([]);
    }
  });

  async function selectDifferent(first: Phone, second: Phone, early: string) {
    await selectLimit(first, 1_000_000);
    await selectLimit(second, 800_000);
    const order = early === 'HP A' ? [first, second] : [second, first];
    await mustSync(order[0]!, order[1]!, order[0]!);
    return order;
  }

  it.each(['HP A', 'HP B'])(
    'SINK-6: keeps the two limits when the two phones select different limits, %s first',
    async (early) => {
      const { first, second } = await twoPreparedLimits(800_000);
      const order = await selectDifferent(first, second, early);

      for (const phone of [first, second]) {
        expect(await nextLimits(phone)).toEqual({
          amounts: [rupiah(1_000_000).amount],
          duplicates: 1,
        });
        expect(await kindsOf(phone)).toEqual(['start_day', 'limit', 'limit']);
      }
      await answerLimits(order[1]!, () => true);
      await mustSync(order[1]!, order[0]!);
      for (const phone of [first, second]) {
        expect(await kindsOf(phone)).toEqual(['start_day', 'duplicate']);
      }
      await selectLimit(order[0]!, 800_000);
      await mustSync(order[0]!, order[1]!);

      for (const phone of [first, second]) {
        expect(await nextLimits(phone)).toEqual({
          amounts: [rupiah(800_000).amount],
          duplicates: 0,
        });
        expect(await kindsOf(phone)).toEqual(['start_day']);
        expect(await phone.unsent()).toBe(0);
        expect(await phone.problems()).toEqual([]);
      }
    },
  );

  it('ANG-9: does not ask when the two phones select the same limit', async () => {
    const { first, second } = await twoPreparedLimits(800_000);
    await selectLimit(first, 800_000);
    await selectLimit(second, 800_000);
    await mustSync(first, second, first);

    for (const phone of [first, second]) {
      expect(await nextLimits(phone)).toEqual({
        amounts: [rupiah(800_000).amount],
        duplicates: 0,
      });
      expect(await kindsOf(phone)).toEqual(['start_day']);
    }
  });

  it('ANG-9: does not ask about two equal amounts', async () => {
    const { first, second } = await twoPreparedLimits(1_000_000);

    for (const phone of [first, second]) {
      expect(await nextLimits(phone)).toEqual({
        amounts: [rupiah(1_000_000).amount],
        duplicates: 0,
      });
      expect(await kindsOf(phone)).toEqual(['start_day']);
    }
  });
});

const selectSide = (phone: Phone, amount: number) =>
  choose(
    phone,
    'group',
    (option) =>
      'limits' in option &&
      (option as KeptLimitsOption).limits.some(
        (limit) =>
          limit.categoryId === categoryOf(phone, 'fun') &&
          limit.amount.amount === rupiah(amount).amount,
      ),
  );

async function moveWithHiddenLimit() {
  const made = await pair({ fun: 1_000_000 });
  const { first, second, wallet } = made;
  await saveStartDay(first.context, 25);
  await saveStartDay(second.context, 28);
  at('2026-12-26', first, second);
  await first.spend(wallet, 'Tiket konser', 980_000, {
    id: randomUUID(),
    categoryId: categoryOf(first, 'fun'),
    date: '2026-12-26' as LocalDate,
  });
  await setLimit(first, 'fun', 800_000);
  await setLimit(first, 'travel', 1_200_000);
  await move(first, 'travel', 180_000, 'fun');
  await mustSync(second, first, second);
  return made;
}

describe('a move and two limits in one period', () => {
  it('ANG-10: changes no limit and has a mark while its limit is not shown', async () => {
    const { first, second } = await moveWithHiddenLimit();

    for (const phone of [first, second]) {
      expect(await limitsOf(phone)).toEqual({ fun: 1_000_000, travel: 1_200_000 });
      expect(await totalOf(phone)).toBe(2_200_000);
      expect((await getPeriodBudgets(phone.context)).marks).toHaveLength(1);
      expect(await kindsOf(phone)).toEqual(['start_day', 'group']);
    }
  });

  it('ANG-10: deletes the other limit and the move when the user selects the limit that is not in it', async () => {
    const { first, second } = await moveWithHiddenLimit();

    await selectSide(first, 1_000_000);
    await mustSync(first, second);

    for (const phone of [first, second]) {
      expect(await limitsOf(phone)).toEqual({ fun: 1_000_000, travel: 1_200_000 });
      expect((await getPeriodBudgets(phone.context)).marks).toEqual([]);
      expect(await kindsOf(phone)).toEqual(['start_day']);
    }
    await selectDay(second, 25);
    await mustSync(second, first);
    expect(await totalOf(first)).toBe(await totalOf(second));
    expect((await getPeriodBudgets(first.context)).marks).toEqual([]);
  });

  it.each(['HP A', 'HP B'])(
    'ANG-10: keeps the move when the two phones select different limits, %s first',
    async (early) => {
      const { first, second } = await moveWithHiddenLimit();
      await selectSide(first, 1_000_000);
      await selectSide(second, 980_000);
      const order = early === 'HP A' ? [first, second] : [second, first];
      await mustSync(order[0]!, order[1]!, order[0]!);

      for (const phone of [first, second]) {
        expect(await limitsOf(phone)).toEqual({ fun: 1_000_000, travel: 1_200_000 });
        expect((await getPeriodBudgets(phone.context)).marks).toHaveLength(1);
        expect(await kindsOf(phone)).toEqual(['start_day', 'limit', 'limit']);
      }
      await answerLimits(order[1]!, (amount) => amount === rupiah(800_000).amount);
      await mustSync(order[1]!, order[0]!);

      for (const phone of [first, second]) {
        expect(await limitsOf(phone)).toEqual({ fun: 980_000, travel: 1_020_000 });
        expect((await getPeriodBudgets(phone.context)).marks).toEqual([]);
        expect(await kindsOf(phone)).toEqual(['start_day']);
        expect(await phone.problems()).toEqual([]);
      }
    },
  );

  it('ANG-10: counts the move when the user selects its limit', async () => {
    const { first, second } = await moveWithHiddenLimit();

    await selectSide(second, 980_000);
    await mustSync(second, first);

    for (const phone of [first, second]) {
      expect(await limitsOf(phone)).toEqual({ fun: 980_000, travel: 1_020_000 });
      expect((await getPeriodBudgets(phone.context)).marks).toEqual([]);
      expect(await kindsOf(phone)).toEqual(['start_day']);
      expect(await phone.problems()).toEqual([]);
    }
  });
});
