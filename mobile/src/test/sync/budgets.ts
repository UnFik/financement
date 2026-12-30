import { randomUUID } from 'node:crypto';
import { openPeriods } from '@/data/budgets/budgetState';
import { deleteLimit, saveLimit } from '@/data/budgets/limits';
import { saveMove } from '@/data/budgets/moves';
import { getPeriodBudgets } from '@/data/budgets/periodBudgets';
import { readPlan } from '@/data/budgets/rows';
import { saveStartDay } from '@/data/budgets/startDay';
import {
  chooseBudgetAnswer,
  listBudgetQuestions,
  type BudgetQuestion,
} from '@/data/sync/budgetQuestions';
import { getSyncStatus } from '@/data/sync/status';
import { todayOf } from '@/data/context';
import type { LocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { mustSync, type Phone, type Team } from './phones';

const keys = {
  food: 'food',
  fun: 'entertainment',
  travel: 'transport',
  shop: 'shopping',
} as const;

export type Name = keyof typeof keys;
export const names = Object.keys(keys) as Name[];
export const amounts = { food: 2_500_000, fun: 1_000_000, travel: 1_200_000, shop: 1_800_000 };

const whole = (amount: number) => amount / rupiah(1).amount;

export const categoryOf = ({ fixtures }: Phone, name: Name) => fixtures.category(keys[name]);

const nameOf = (phone: Phone, categoryId: string) =>
  names.find((name) => categoryOf(phone, name) === categoryId)!;

async function periodStart({ context }: Phone) {
  const plan = await readPlan(context.database);
  return openPeriods(plan, todayOf(context)).current.start;
}

export async function setLimit(phone: Phone, name: Name, value: number) {
  await saveLimit(phone.context, {
    categoryId: categoryOf(phone, name),
    periodStart: await periodStart(phone),
    amount: rupiah(value),
  });
}

export async function removeLimit(phone: Phone, name: Name) {
  await deleteLimit(phone.context, {
    categoryId: categoryOf(phone, name),
    periodStart: await periodStart(phone),
  });
}

export async function move(phone: Phone, from: Name, value = 180_000, to: Name = 'food') {
  const { isMoved } = await saveMove(phone.context, {
    sourceCategoryId: categoryOf(phone, from),
    targetCategoryId: categoryOf(phone, to),
    amount: rupiah(value),
  });
  if (!isMoved) throw new Error(`${phone.name}: the app did not offer the move.`);
}

export async function limitsOf(phone: Phone) {
  const { budgets } = await getPeriodBudgets(phone.context);
  return Object.fromEntries(
    budgets.map(({ category, use }) => [nameOf(phone, category.id), whole(use.limit.amount)]),
  );
}

export async function totalOf(phone: Phone) {
  return Object.values(await limitsOf(phone)).reduce((sum, value) => sum + value, 0);
}

export const decisionsOf = ({ context }: Phone) => listBudgetQuestions(context);

export async function decisionCount({ context }: Phone) {
  const { questions, budgetQuestions } = await getSyncStatus(context);
  return questions.length + budgetQuestions.length;
}

export function describeOptions(phone: Phone, question: BudgetQuestion) {
  if (question.kind === 'refunds') return [];
  if (question.kind === 'refunded_deletion') {
    return question.options.map(({ id }) => id.split(':')[0]!);
  }
  if (question.kind === 'refund') {
    return question.options.map(({ amount, isDeleted, isThisPhone }) => {
      const value = isDeleted ? 'deleted' : String(whole(amount.amount));
      return `${value} ${isThisPhone ? 'this' : 'other'}`;
    });
  }
  if (question.kind === 'start_day') {
    return question.options.map(({ startDay }) => `day ${startDay}`);
  }
  if (question.kind === 'limit' || question.kind === 'duplicate') {
    return question.options.map(({ amount, isDeleted, isThisPhone }) => {
      const value = isDeleted ? 'deleted' : String(whole(amount.amount));
      return `${value} ${isThisPhone ? 'this' : 'other'}`;
    });
  }
  return question.options.map((option) => {
    if ('writtenId' in option) {
      const sources = option.moves.map((it) => nameOf(phone, it.sourceCategoryId));
      return `both ${sources.join(' ')}`;
    }
    if ('limits' in option) {
      const sides = option.limits.map(({ categoryId, amount, isDeleted }) => {
        const value = isDeleted ? 'deleted' : String(whole(amount.amount));
        return `${nameOf(phone, categoryId)} ${value}`;
      });
      return `keep ${sides.join(' ')}`;
    }
    return `move ${nameOf(phone, option.sourceCategoryId)}`;
  });
}

export async function answer(phone: Phone, wanted: string) {
  for (const question of await decisionsOf(phone)) {
    const found = describeOptions(phone, question).findIndex((text) => text.startsWith(wanted));
    if (found < 0) continue;
    const seen = question.options.map(({ id }) => id);
    return chooseBudgetAnswer(phone.context, {
      id: question.id,
      optionId: seen[found]!,
      seen,
    });
  }
  throw new Error(`${phone.name}: no question has the option ${wanted}.`);
}

export async function spendIn(phone: Phone, wallet: string, name: Name, value: number) {
  const id = randomUUID();
  return phone.spend(wallet, `Belanja ${name} ${id.slice(0, 4)}`, value, {
    id,
    categoryId: categoryOf(phone, name),
  });
}

export async function budgetPair(team: Team, limits: Partial<typeof amounts> = amounts) {
  const { first, second, credentials, code } = await team.pair();
  const wallet = await first.addWallet('Tunai', 20_000_000);
  for (const name of names) {
    const value = limits[name];
    if (value !== undefined) await setLimit(first, name, value);
  }
  await spendIn(first, wallet, 'food', 2_680_000);
  await mustSync(first, second);
  return { first, second, wallet, credentials, code };
}

export async function syncInOrder(early: Phone, late: Phone) {
  await mustSync(early, late, early);
}

export async function hiddenMove(
  team: Team,
  shown: Partial<typeof amounts>,
  also: Partial<typeof amounts> = {},
) {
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
  for (const name of names) {
    const value = also[name];
    if (value !== undefined) await setLimit(second, name, value);
  }
  if (shown.shop !== undefined) {
    await setLimit(first, 'shop', shown.shop + 100_000);
    await first.spend(wallet, 'Kaset', 100_000, {
      categoryId: categoryOf(first, 'fun'),
      date: '2026-12-26' as LocalDate,
    });
    await move(first, 'shop', 100_000, 'fun');
  }
  await mustSync(second, first, second, first);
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
