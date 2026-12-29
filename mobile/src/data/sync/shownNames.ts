import { categoryNameOf, type BuiltInNames } from '@/data/categories/builtInCategories';
import type { CategoryRow } from '@/data/categories/categoryRows';
import type { Sql } from '@/data/database/types';
import { shownNamesOf, type NamedItem } from '@/domain/sync/shownNames';

interface NameRow extends NamedItem {
  readonly shown_name: string | null;
  readonly group: string;
}

type NamedTable = 'wallets' | 'categories' | 'favorites';

const asStored = (row: Omit<NameRow, 'isBuiltIn'>): NameRow => ({ ...row, isBuiltIn: false });

const asCategory = (row: CategoryRow, builtInNames: BuiltInNames): NameRow => {
  const { built_in_key: builtInKey, name } = row;
  const label = builtInKey === null ? { builtInKey, name: name ?? '' } : { builtInKey, name };
  return {
    id: row.id,
    name: categoryNameOf(label, builtInNames),
    createdAt: builtInKey === null ? row.created_at : 0,
    isBuiltIn: builtInKey !== null,
    shown_name: row.shown_name,
    group: row.type,
  };
};

async function refreshTable(sql: Sql, table: NamedTable, rows: readonly NameRow[]) {
  for (const group of new Set(rows.map((row) => row.group))) {
    const items = rows.filter((row) => row.group === group);
    const shown = shownNamesOf(items);
    for (const { id, name, shown_name: before } of items) {
      const found = shown.get(id) ?? name;
      const after = found === name ? null : found;
      if (after === before) continue;
      await sql.run(`UPDATE ${table} SET shown_name = ? WHERE id = ?`, [after, id]);
    }
  }
}

export async function refreshWalletNames(sql: Sql): Promise<void> {
  const rows = await sql.all<Omit<NameRow, 'isBuiltIn'>>(
    `SELECT id, name, created_at AS createdAt, shown_name, '' AS "group" FROM wallets`,
  );
  await refreshTable(sql, 'wallets', rows.map(asStored));
}

export async function refreshFavoriteNames(sql: Sql): Promise<void> {
  const rows = await sql.all<Omit<NameRow, 'isBuiltIn'>>(
    `SELECT id, name, created_at AS createdAt, shown_name, record_type AS "group" FROM favorites`,
  );
  await refreshTable(sql, 'favorites', rows.map(asStored));
}

export async function refreshCategoryNames(sql: Sql, builtInNames: BuiltInNames): Promise<void> {
  const rows = await sql.all<CategoryRow>('SELECT * FROM categories');
  await refreshTable(
    sql,
    'categories',
    rows.map((row) => asCategory(row, builtInNames)),
  );
}

export async function refreshShownNames(sql: Sql, builtInNames: BuiltInNames): Promise<void> {
  await refreshWalletNames(sql);
  await refreshCategoryNames(sql, builtInNames);
  await refreshFavoriteNames(sql);
}
