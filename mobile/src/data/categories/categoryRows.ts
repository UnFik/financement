import type { DataContext } from '@/data/context';
import type { Sql, SqlValue } from '@/data/database/types';
import { saveHistory } from '@/data/records/history';
import type {
  BuiltInCategoryKey,
  Category,
  CategoryLabel,
  CategoryName,
  CategoryType,
} from '@/data/types';
import { DomainError } from '@/domain/errors';
import { builtInIcons } from './builtInCategories';

export interface CategoryLabelRow {
  id: string;
  type: CategoryType;
  built_in_key: BuiltInCategoryKey | null;
  name: string | null;
  icon: string | null;
  shown_name?: string | null;
}

export interface CategoryRow extends CategoryLabelRow {
  position: number;
  created_at: number;
  updated_at: number;
  archived_at: number | null;
  shown_name: string | null;
  auto_archived: number;
}

function toName({ built_in_key: key, name, shown_name }: CategoryLabelRow): CategoryName {
  const shown = shown_name ?? name;
  return key === null ? { builtInKey: key, name: shown ?? '' } : { builtInKey: key, name: shown };
}

const defaultIcon = (key: BuiltInCategoryKey | null) => builtInIcons[key ?? 'other'];

export const toCategoryLabel = (row: CategoryLabelRow): CategoryLabel => ({
  id: row.id,
  type: row.type,
  icon: row.icon ?? defaultIcon(row.built_in_key),
  ...toName(row),
});

export const isArchivedRow = (row: CategoryRow) =>
  row.archived_at !== null || row.auto_archived === 1;

const toCategory = (row: CategoryRow): Category => ({
  ...toCategoryLabel(row),
  isArchived: isArchivedRow(row),
});

export async function readCategories(
  sql: Sql,
  condition = 'TRUE',
  params: readonly SqlValue[] = [],
): Promise<Category[]> {
  const rows = await sql.all<CategoryRow>(
    `SELECT * FROM categories WHERE ${condition} ORDER BY type, position, created_at, id`,
    params,
  );
  return rows.map(toCategory);
}

export async function readCategoryRow(sql: Sql, id: string): Promise<CategoryRow> {
  const row = await sql.first<CategoryRow>('SELECT * FROM categories WHERE id = ?', [id]);
  if (!row) throw new DomainError('category_not_found');
  return row;
}

export async function insertCategory(
  sql: Sql,
  context: Pick<DataContext, 'now' | 'newId'>,
  { id, type, built_in_key, name, icon }: CategoryLabelRow,
): Promise<void> {
  const now = context.now();
  await sql.run(
    `INSERT INTO categories
       (id, type, built_in_key, name, icon, position, created_at, updated_at)
     SELECT ?, ?, ?, ?, ?, COALESCE(MAX(position), 0) + 1, ?, ? FROM categories WHERE type = ?`,
    [id, type, built_in_key, name, icon, now, now, type],
  );
  const after = await readCategoryRow(sql, id);
  await saveHistory(sql, context, { entity: 'category', id, before: null, after });
}

export async function updateCategory(
  sql: Sql,
  context: Pick<DataContext, 'now' | 'newId'>,
  before: CategoryRow,
  values: Partial<Pick<CategoryRow, 'name' | 'icon' | 'archived_at'>>,
): Promise<void> {
  const after = { ...before, ...values, updated_at: context.now() };
  await sql.run(
    'UPDATE categories SET name = ?, icon = ?, archived_at = ?, updated_at = ? WHERE id = ?',
    [after.name, after.icon, after.archived_at, after.updated_at, before.id],
  );
  await saveHistory(sql, context, { entity: 'category', id: before.id, before, after });
}
