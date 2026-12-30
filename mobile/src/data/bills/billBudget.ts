import {
  builtInIcons,
  categoryNameOf,
  type BuiltInNames,
} from '@/data/categories/builtInCategories';
import { insertCategory, readCategories } from '@/data/categories/categoryRows';
import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { refreshCategoryNames } from '@/data/sync/shownNames';
import { DomainError } from '@/domain/errors';
import { throwProblems } from '@/domain/records/inputError';
import { cleanName, nameProblem } from '@/domain/records/names';

export type BudgetChoice =
  | { readonly type: 'new'; readonly categoryId: string }
  | { readonly type: 'existing'; readonly categoryId: string }
  | { readonly type: 'none' };

export interface BudgetRequest {
  readonly budget: BudgetChoice;
  readonly name: string;
  readonly currentCategoryId: string | null;
}

async function findCategory(sql: Sql, id: string) {
  return sql.first<{ type: string; archived_at: number | null; auto_archived: number }>(
    'SELECT type, archived_at, auto_archived FROM categories WHERE id = ?',
    [id],
  );
}

export async function takeBudget(
  sql: Sql,
  context: DataContext,
  { budget, name, currentCategoryId }: BudgetRequest,
  builtInNames: BuiltInNames,
): Promise<string | null> {
  if (budget.type === 'none') return null;
  const { categoryId } = budget;
  const found = await findCategory(sql, categoryId);
  if (budget.type === 'existing') {
    if (found?.type !== 'expense') throw new DomainError('category_not_found');
    const isArchived = found.archived_at !== null || found.auto_archived === 1;
    if (isArchived && categoryId !== currentCategoryId) {
      throw new DomainError('category_archived');
    }
    return categoryId;
  }
  if (found) return categoryId;
  const others = await readCategories(sql, "type = 'expense'");
  throwProblems({
    name: nameProblem(
      name,
      others.map((other) => categoryNameOf(other, builtInNames)),
    ),
  });
  await insertCategory(sql, context, {
    id: categoryId,
    type: 'expense',
    built_in_key: null,
    name: cleanName(name),
    icon: builtInIcons.other,
  });
  await refreshCategoryNames(sql, builtInNames);
  return categoryId;
}
