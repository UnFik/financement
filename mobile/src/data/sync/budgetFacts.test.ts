import { randomUUID } from 'node:crypto';
import { getExpenseRefunds, saveRefund } from '@/data/records/refunds';
import { saveStartDay } from '@/data/budgets/startDay';
import { deleteRecord } from '@/data/records/trash';
import type { LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { listBudgetQuestions, type BudgetQuestion } from './budgetQuestions';
import {
  answer,
  budgetPair,
  categoryOf,
  decisionsOf,
  limitsOf,
  move,
  removeLimit,
  setLimit,
  spendIn,
  totalOf,
} from '@/test/sync/budgets';
import {
  createPhone,
  idOf,
  mustSync,
  replaceCode,
  startSync,
  startTeam,
  type Credentials,
  type Phone,
} from '@/test/sync/phones';
import { mergeRecords } from './join';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const at = (time: string, ...phones: readonly Phone[]) => {
  for (const phone of phones) phone.context.setNow(`2026-12-21T${time}:00+07:00`);
};

const timeOf = (time: string) => Date.parse(`2026-12-21T${time}:00+07:00`);

async function pair(limits?: Parameters<typeof budgetPair>[1]) {
  const made = await budgetPair(team, limits);
  at('10:00', made.first, made.second);
  return made;
}

async function questionOf<Kind extends BudgetQuestion['kind']>(phone: Phone, kind: Kind) {
  const found = (await listBudgetQuestions(phone.context)).find(
    (question): question is Extract<BudgetQuestion, { kind: Kind }> => question.kind === kind,
  );
  if (!found) throw new Error(`${phone.name}: no ${kind} question.`);
  return found;
}

async function refund(phone: Phone, expenseId: string, value: number) {
  await saveRefund(phone.context, {
    id: randomUUID(),
    expenseId,
    categoryId: null,
    amount: rupiah(value),
    date: '2026-12-21' as LocalDate,
  });
}

async function pairWithExpense() {
  const made = await pair();
  const expense = await spendIn(made.first, made.wallet, 'fun', 100_000);
  await mustSync(made.first, made.second);
  return { ...made, expense };
}

const otherPhone = { phoneName: 'HP B', isThisPhone: false };
const thisPhone = { isThisPhone: true };

describe('the facts of a decision about a limit', () => {
  it('gives the amount before two changes of one limit, and the times', async () => {
    const { first, second } = await pair();
    at('18:10', first);
    at('18:52', second);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await mustSync(second, first, second);
    const question = await questionOf(first, 'limit');
    expect(question.isAdded).toBe(false);
    expect(question.previousAmount).toEqual(rupiah(2_500_000));
    expect(question.options.map(({ time }) => time).sort()).toEqual([
      timeOf('18:10'),
      timeOf('18:52'),
    ]);
  });

  it('keeps the amount before when one phone changes the limit two times offline', async () => {
    const { first, second } = await pair();
    await setLimit(first, 'food', 2_900_000);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await mustSync(second, first, second);
    for (const phone of [first, second]) {
      expect((await questionOf(phone, 'limit')).previousAmount).toEqual(rupiah(2_500_000));
    }
  });

  it('gives the amount before a change and a deletion', async () => {
    const { first, second } = await pair();
    await setLimit(first, 'fun', 1_100_000);
    await removeLimit(second, 'fun');
    await mustSync(second, first, second);
    const question = await questionOf(first, 'limit');
    expect(question.isAdded).toBe(false);
    expect(question.previousAmount).toEqual(rupiah(1_000_000));
  });

  it('gives no amount before when the two changes start from different versions', async () => {
    const { first, second } = await pair();
    await setLimit(first, 'food', 2_900_000);
    await mustSync(first);
    await setLimit(first, 'food', 3_000_000);
    await setLimit(second, 'food', 2_300_000);
    await mustSync(second, first, second);
    for (const phone of [first, second]) {
      expect((await questionOf(phone, 'limit')).previousAmount).toBeNull();
    }
  });

  it('tells that two phones added a limit', async () => {
    const { first, second } = await pair({ food: 2_500_000 });
    await setLimit(first, 'fun', 1_000_000);
    await setLimit(second, 'fun', 800_000);
    await mustSync(first, second, first);
    for (const phone of [first, second]) {
      const question = await questionOf(phone, 'limit');
      expect(question.isAdded).toBe(true);
      expect(question.previousAmount).toBeNull();
    }
  });
});

const factsOf = async (phone: Phone) => {
  const { isAdded, previousAmount } = await questionOf(phone, 'limit');
  return { isAdded, previousAmount };
};

async function joinNewPhone(credentials: Credentials, code: string) {
  const third = await createPhone('HP C');
  await team.join(third, credentials, code);
  await mustSync(third);
  return third;
}

const lostCases = [
  {
    name: 'two changes',
    limits: undefined,
    values: [3_000_000, 2_300_000],
    truth: { isAdded: false, previousAmount: rupiah(2_500_000) },
  },
  {
    name: 'two new limits',
    limits: { fun: 1_000_000 },
    values: [3_000_000, 2_300_000],
    truth: { isAdded: true, previousAmount: null },
  },
];

async function conflictOf({ limits, values }: (typeof lostCases)[number]) {
  const made = await pair(limits);
  await team.server.makeBackup();
  await setLimit(made.first, 'food', values[0]!);
  await setLimit(made.second, 'food', values[1]!);
  await mustSync(made.first, made.second, made.first);
  return made;
}

function expectNoWrongFact(
  found: Awaited<ReturnType<typeof factsOf>>,
  truth: (typeof lostCases)[number]['truth'],
) {
  expect([false, truth.isAdded]).toContain(found.isAdded);
  expect([null, truth.previousAmount]).toContainEqual(found.previousAmount);
}

describe('the facts after a loss of data on the server', () => {
  it.each(lostCases)('gives no wrong fact after a restore, for $name', async (lost) => {
    const { first, second, credentials, code } = await conflictOf(lost);

    await team.server.restore();
    await mustSync(first, second, first, second);
    const third = await joinNewPhone(credentials, code);

    for (const phone of [first, second, third]) {
      expectNoWrongFact(await factsOf(phone), lost.truth);
    }
  });

  it.each(lostCases)('gives no wrong fact after a removed phone, for $name', async (lost) => {
    const { first, second, credentials } = await conflictOf(lost);

    const code = await replaceCode(first, await idOf(second));
    await mustSync(first);
    const third = await joinNewPhone(credentials, code);

    for (const phone of [first, third]) {
      expectNoWrongFact(await factsOf(phone), lost.truth);
    }
  });
});

describe('the facts of other decisions', () => {
  it('tells that a join gives two new limits', async () => {
    const first = await createPhone('HP A');
    await setLimit(first, 'fun', 1_000_000);
    const credentials = await team.signUp(first);
    const code = await startSync(first);
    await mustSync(first);
    const second = await createPhone('HP B');
    await setLimit(second, 'fun', 800_000);
    await team.join(second, credentials, code);
    await mustSync(second);
    await mergeRecords(second.context);
    await mustSync(second, first, second);
    for (const phone of [first, second]) {
      const question = await questionOf(phone, 'limit');
      expect(question.isAdded).toBe(true);
      expect(question.previousAmount).toBeNull();
    }
  });

  it('gives the time of each start day', async () => {
    const { first, second } = await pair();
    at('18:52', first, second);
    await saveStartDay(first.context, 25);
    await saveStartDay(second.context, 28);
    await mustSync(second, first, second);
    const { options } = await questionOf(first, 'start_day');
    expect(options.map(({ time }) => time)).toEqual([expect.any(Number), expect.any(Number)]);
  });

  it('gives the time of a move and of the changed limit', async () => {
    const { first, second } = await pair();
    at('18:52', first, second);
    await move(first, 'fun');
    await setLimit(second, 'fun', 900_000);
    await mustSync(second, first, second);
    const { options } = await questionOf(first, 'move');
    const times = options.flatMap((option): readonly { time: number | null }[] => {
      if ('writtenId' in option) return option.moves;
      return 'limits' in option ? option.limits : [option];
    });
    expect(times.length).toBeGreaterThan(1);
    for (const { time } of times) expect(time).toBeGreaterThanOrEqual(timeOf('18:52'));
  });
});

describe('the facts of a decision about moves', () => {
  async function threeMoves() {
    const made = await pair();
    const { first, second, credentials, code } = made;
    const third = await createPhone('HP C');
    await team.join(third, credentials, code);
    await mustSync(third, first, second);
    at('18:52', first, second, third);
    await move(first, 'fun');
    await move(second, 'travel');
    await move(third, 'shop');
    await mustSync(second, third, first, second, third);
    return { first, second, third };
  }

  it.each(['fun', 'travel', 'shop'])(
    'SINK-5: asks one question for three sources, and %s ends it',
    async (source) => {
      const { first, second, third } = await threeMoves();
      for (const phone of [first, second, third]) {
        const questions = await decisionsOf(phone);
        expect(questions.map(({ kind }) => kind)).toEqual(['move']);
        const question = await questionOf(phone, 'move');
        expect(question.options).toHaveLength(3);
        expect(question.options).toMatchObject(Array(3).fill({ time: timeOf('18:52') }));
      }
      const before = await totalOf(first);
      expect(await answer(first, `move ${source}`)).toMatchObject({ result: 'saved' });
      await mustSync(first, second, third);
      for (const phone of [first, second, third]) {
        expect(await decisionsOf(phone)).toEqual([]);
        expect(await totalOf(phone)).toBe(before);
        expect(await limitsOf(phone)).toEqual(await limitsOf(first));
      }
      expect((await limitsOf(first)).food).toBe(2_680_000);
    },
  );

  it('ends the question after two different selections of three sources', async () => {
    const { first, second, third } = await threeMoves();
    const before = await totalOf(first);
    await answer(first, 'move fun');
    await answer(second, 'move travel');
    await mustSync(first, second, third, first);
    for (let round = 0; round < 3 && (await decisionsOf(first)).length > 0; round += 1) {
      expect(await decisionsOf(first)).toHaveLength(1);
      await answer(first, 'move');
      await mustSync(first, second, third, first);
    }
    for (const phone of [first, second, third]) {
      expect(await decisionsOf(phone)).toEqual([]);
      expect(await totalOf(phone)).toBe(before);
    }
  });
});

describe('the facts of a decision about a refund', () => {
  it('gives the amount before and the phone of a smaller expense', async () => {
    const { first, second, expense } = await pairWithExpense();
    at('18:00', second);
    await refund(first, expense, 80_000);
    await second.change(expense, 50_000);
    await mustSync(second, first, second);
    const question = await questionOf(first, 'refunds');
    expect(question.previousAmount).toEqual(rupiah(100_000));
    expect(question.changedBy).toEqual(otherPhone);
    expect(question.time).toBe(timeOf('18:00'));
    expect(question.category).toMatchObject({ id: categoryOf(first, 'fun') });
    expect((await questionOf(second, 'refunds')).changedBy).toMatchObject(thisPhone);
  });

  it('gives no amount before when the expense did not change', async () => {
    const { first, second, expense } = await pairWithExpense();
    await refund(first, expense, 60_000);
    await refund(second, expense, 70_000);
    await mustSync(second, first, second);
    for (const phone of [first, second]) {
      const question = await questionOf(phone, 'refunds');
      expect(question.previousAmount).toBeNull();
      expect(question.changedBy).toBeNull();
    }
    const found = await getExpenseRefunds(first.context, expense);
    expect(found?.refunds.map(({ isThisPhone }) => isThisPhone).sort()).toEqual([false, true]);
    expect(found?.refunds.find(({ isThisPhone }) => !isThisPhone)).toMatchObject(otherPhone);
  });

  it('gives the phone that deleted the expense', async () => {
    const { first, second, expense } = await pairWithExpense();
    at('18:00', second);
    await refund(first, expense, 40_000);
    await deleteRecord(second.context, expense);
    await mustSync(second, first, second);
    const question = await questionOf(first, 'refunded_deletion');
    expect(question.deletedBy).toEqual(otherPhone);
    expect(question.time).toBe(timeOf('18:00'));
    expect(question.refunds).toMatchObject([{ time: expect.any(Number), ...thisPhone }]);
    expect((await questionOf(second, 'refunded_deletion')).deletedBy).toMatchObject(thisPhone);
  });
});
