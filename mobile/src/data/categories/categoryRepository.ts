import { billCategories, isActiveBill, madeByBill, settleArchives } from '@/data/bills/archive';
import { readBills, saveBillRow } from '@/data/bills/billRows';
import { todayOf, type DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { refreshCategoryNames } from '@/data/sync/shownNames';
import type { Category, CategoryType } from '@/data/types';
import { DomainError } from '@/domain/errors';
import { throwProblems } from '@/domain/records/inputError';
import { cleanName, nameProblem } from '@/domain/records/names';
import {
  builtInCategories,
  builtInIcons,
  categoryNameOf,
  type BuiltInNames,
} from './builtInCategories';
import {
  insertCategory,
  isArchivedRow,
  readCategories,
  readCategoryRow,
  toCategoryLabel,
  updateCategory,
} from './categoryRows';

export interface CategoryLists {
  readonly expense: readonly Category[];
  readonly income: readonly Category[];
  readonly archived: readonly Category[];
}

export interface CategoryChange {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
}

export interface CategoryInput extends CategoryChange {
  readonly type: CategoryType;
}

async function checkName(
  sql: Sql,
  { id, type, name }: Omit<CategoryInput, 'icon'>,
  builtInNames: BuiltInNames,
) {
  const others = await readCategories(sql, 'type = ? AND id <> ?', [type, id]);
  throwProblems({
    name: nameProblem(
      name,
      others.map((other) => categoryNameOf(other, builtInNames)),
    ),
  });
}

export function addBuiltInCategories(context: DataContext): Promise<void> {
  return context.database.write(async (sql) => {
    const rows = await sql.all<{ id: string }>(
      "SELECT type || ' ' || built_in_key AS id FROM categories WHERE built_in_key IS NOT NULL",
    );
    const existing = new Set(rows.map(({ id }) => id));
    for (const { id, type, key } of builtInCategories) {
      if (existing.has(`${type} ${key}`)) continue;
      await insertCategory(sql, context, {
        id,
        type,
        built_in_key: key,
        name: null,
        icon: null,
      });
    }
  });
}

export async function listCategories({ database }: DataContext): Promise<CategoryLists> {
  const makers = await database.all('SELECT 1 FROM bills WHERE made_category = 1 LIMIT 1');
  const made = madeByBill(makers.length > 0 ? await database.write((sql) => readBills(sql)) : []);
  const categories = (await readCategories(database)).map((category) => {
    const source = made.get(category.id);
    return source ? { ...category, madeByBill: source } : category;
  });
  const active = categories.filter(({ isArchived }) => !isArchived);
  return {
    expense: active.filter(({ type }) => type === 'expense'),
    income: active.filter(({ type }) => type === 'income'),
    archived: categories.filter(({ isArchived }) => isArchived),
  };
}

export function addCategory(
  context: DataContext,
  input: CategoryInput,
  builtInNames: BuiltInNames,
): Promise<void> {
  return context.database.write(async (sql) => {
    if ((await readCategories(sql, 'id = ?', [input.id])).length > 0) return;
    await checkName(sql, input, builtInNames);
    const { id, type, name, icon } = input;
    await insertCategory(sql, context, {
      id,
      type,
      built_in_key: null,
      name: cleanName(name),
      icon,
    });
    await refreshCategoryNames(sql, builtInNames);
  });
}

export function changeCategory(
  context: DataContext,
  { id, name, icon }: CategoryChange,
  builtInNames: BuiltInNames,
): Promise<void> {
  return context.database.write(async (sql) => {
    const row = await readCategoryRow(sql, id);
    await checkName(sql, { id, type: row.type, name }, builtInNames);
    const newName = cleanName(name);
    const key = row.built_in_key;
    const isSameName = newName === cleanName(categoryNameOf(toCategoryLabel(row), builtInNames));
    const ownName = key !== null && newName === builtInNames[key] ? null : newName;
    await updateCategory(sql, context, row, {
      name: isSameName ? row.name : ownName,
      icon: key !== null && icon === builtInIcons[key] ? null : icon,
    });
    await refreshCategoryNames(sql, builtInNames);
  });
}

export function archiveCategory(context: DataContext, id: string): Promise<void> {
  return context.database.write(async (sql) => {
    const row = await readCategoryRow(sql, id);
    if (isArchivedRow(row)) return;
    const others = await readCategories(
      sql,
      'archived_at IS NULL AND auto_archived = 0 AND type = ? AND id <> ?',
      [row.type, id],
    );
    if (others.length === 0) throw new DomainError('last_active_category');
    const today = todayOf(context);
    const isInUse = (await readBills(sql)).some(
      (bill) => isActiveBill(bill, today) && billCategories(bill, today).has(id),
    );
    if (isInUse) throw new DomainError('category_in_bill');
    await updateCategory(sql, context, row, { archived_at: context.now() });
  });
}

async function keepAsOrdinary(sql: Sql, context: DataContext, categoryId: string) {
  for (const { id, values } of await readBills(sql)) {
    const isMaker = values.made_category && values.terms.at(-1)!.category_id === categoryId;
    if (!isMaker) continue;
    const next = { ...values, made_category: false, updated_at: context.now() };
    await saveBillRow(sql, context, id, values, next);
  }
}

export function activateCategory(context: DataContext, id: string): Promise<void> {
  return context.database.write(async (sql) => {
    const row = await readCategoryRow(sql, id);
    if (row.auto_archived === 1) await keepAsOrdinary(sql, context, id);
    if (row.archived_at !== null) await updateCategory(sql, context, row, { archived_at: null });
    await settleArchives(sql, context);
  });
}
