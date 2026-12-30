import { isArchivedRow, readCategories, readCategoryRow } from '@/data/categories/categoryRows';
import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import type { Category, NewWarning } from '@/data/types';
import type { LimitValues } from '@/domain/budgets/budgetValues';
import { tagOf } from '@/domain/budgets/startDayPlan';
import { DomainError } from '@/domain/errors';
import type { LocalDate } from '@/domain/localDate';
import { money, type Money } from '@/domain/money';
import { periodBefore, type Period } from '@/domain/period';
import { amountProblem } from '@/domain/records/entryAmount';
import { throwProblems } from '@/domain/records/inputError';
import {
  findShown,
  knownMoves,
  openPeriod,
  openPeriods,
  readBudgetState,
  type BudgetState,
} from './budgetState';
import { limitId } from './ids';
import { saveLimitRow } from './rows';
import { withBudgetWarnings } from './warnings';

export interface LimitInput {
  readonly categoryId: string | null;
  readonly periodStart: LocalDate;
  readonly amount: Money;
}

export interface CopyOffer {
  readonly from: Period;
  readonly to: Period;
  readonly limits: readonly { readonly category: Category; readonly amount: Money }[];
}

export async function writeLimit(
  sql: Sql,
  context: DataContext,
  state: BudgetState,
  period: Period,
  categoryId: string,
  { amount, isDeleted }: { amount: number; isDeleted: boolean },
) {
  const shown = findShown(state, period, categoryId);
  const own = shown && !shown.isInherited ? shown : null;
  const id = own?.limit.id ?? limitId(categoryId, period.start, tagOf(state.plan));
  const before = own?.limit.values ?? null;
  const now = context.now();
  const counted = own?.now.moves ?? [];
  const after: LimitValues = {
    category_id: categoryId,
    period_start: before?.period_start ?? period.start,
    tag: before?.tag ?? tagOf(state.plan),
    made_in: before?.made_in ?? openPeriods(state.plan, todayOf(context)).current.start,
    amount,
    moves: counted,
    without: knownMoves(state, id).filter((move) => !counted.includes(move)),
    created_at: before?.created_at ?? now,
    updated_at: now,
    deleted_at: isDeleted ? now : null,
  };
  await saveLimitRow(sql, context, id, before, after);
}

export async function saveLimit(
  context: DataContext,
  input: LimitInput,
): Promise<readonly NewWarning[]> {
  const { categoryId, periodStart, amount } = input;
  throwProblems({
    amount: amountProblem(amount),
    category: categoryId === null ? 'missing' : undefined,
  });
  if (categoryId === null) return [];
  return context.database.write(async (sql) => {
    const state = await readBudgetState(sql);
    const period = openPeriod(state.plan, todayOf(context), periodStart);
    const category = await readCategoryRow(sql, categoryId);
    if (category.type !== 'expense') throw new DomainError('category_not_found');
    const shown = findShown(state, period, categoryId);
    const isThere = shown !== null && !shown.now.isDeleted;
    if (!isThere && isArchivedRow(category)) throw new DomainError('category_archived');
    if (isThere && shown.now.limit === amount.amount) return [];
    const { warnings } = await withBudgetWarnings(
      sql,
      context,
      isThere ? 'limit_changed' : 'limit_added',
      () =>
        writeLimit(sql, context, state, period, categoryId, {
          amount: amount.amount,
          isDeleted: false,
        }),
    );
    return warnings;
  });
}

export async function deleteLimit(
  context: DataContext,
  { categoryId, periodStart }: { categoryId: string; periodStart: LocalDate },
): Promise<void> {
  await context.database.write(async (sql) => {
    const state = await readBudgetState(sql);
    const period = openPeriod(state.plan, todayOf(context), periodStart);
    const shown = findShown(state, period, categoryId);
    if (!shown || shown.now.isDeleted) return;
    await writeLimit(sql, context, state, period, categoryId, {
      amount: shown.now.typed,
      isDeleted: true,
    });
  });
}

async function findCopy(
  sql: Sql,
  context: DataContext,
  state: BudgetState,
  destinationStart: LocalDate,
): Promise<CopyOffer> {
  const to = openPeriod(state.plan, todayOf(context), destinationStart);
  const from = periodBefore(to, state.plan.changes);
  const categories = await readCategories(sql, "type = 'expense'");
  const limits = categories.flatMap((category) => {
    const source = findShown(state, from, category.id);
    const present = findShown(state, to, category.id);
    const isLeftOut = category.isArchived || (present !== null && !present.now.isDeleted);
    if (isLeftOut || !source || source.now.isDeleted) return [];
    return [{ category, amount: money(source.now.typed) }];
  });
  return { from, to, limits };
}

export function getCopyOffer(context: DataContext, destinationStart: LocalDate) {
  return context.database.write(async (sql) => {
    const offer = await findCopy(sql, context, await readBudgetState(sql), destinationStart);
    return offer.limits.length > 0 ? offer : null;
  });
}

export function copyLimits(
  context: DataContext,
  destinationStart: LocalDate,
): Promise<readonly NewWarning[]> {
  return context.database.write(async (sql) => {
    const state = await readBudgetState(sql);
    const { to, limits } = await findCopy(sql, context, state, destinationStart);
    const { warnings } = await withBudgetWarnings(sql, context, 'limit_copied', async () => {
      for (const { category, amount } of limits) {
        await writeLimit(sql, context, state, to, category.id, {
          amount: amount.amount,
          isDeleted: false,
        });
      }
    });
    return warnings;
  });
}
