import { categoryNameOf, type BuiltInNames } from '@/data/categories/builtInCategories';
import type { CategoryRow } from '@/data/categories/categoryRows';
import type { Sql } from '@/data/database/types';
import { shownNamesOf, type NamedItem } from '@/domain/sync/shownNames';

interface NameRow extends NamedItem {
  readonly shown_name: string | null;
  readonly group: string;
}

type NamedTable = 'wallets' | 'categories' | 'favorites';

async function readNames(sql: Sql, builtInNames: BuiltInNames) {
  const wallets = await sql.all<Omit<NameRow, 'isBuiltIn'>>(
    `SELECT id, name, created_at AS createdAt, shown_name, '' AS "group" FROM wallets`,
  );
  const favorites = await sql.all<Omit<NameRow, 'isBuiltIn'>>(
    `SELECT id, name, created_at AS createdAt, shown_name, record_type AS "group" FROM favorites`,
  );
  const categories = await sql.all<CategoryRow & { shown_name: string | null }>(
    'SELECT * FROM categories',
  );
  const asStored = (row: Omit<NameRow, 'isBuiltIn'>): NameRow => ({
    ...row,
    isBuiltIn: false,
  });
  return {
    wallets: wallets.map(asStored),
    favorites: favorites.map(asStored),
    categories: categories.map((row): NameRow => {
      const label =
        row.built_in_key === null
          ? ({ builtInKey: null, name: row.name ?? '' } as const)
          : ({ builtInKey: row.built_in_key, name: row.name } as const);
      return {
        id: row.id,
        name: categoryNameOf(label, builtInNames),
        createdAt: row.built_in_key === null ? row.created_at : 0,
        isBuiltIn: row.built_in_key !== null,
        shown_name: row.shown_name,
        group: row.type,
      };
    }),
  };
}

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

export async function refreshShownNames(sql: Sql, builtInNames: BuiltInNames): Promise<void> {
  const { wallets, categories, favorites } = await readNames(sql, builtInNames);
  await refreshTable(sql, 'wallets', wallets);
  await refreshTable(sql, 'categories', categories);
  await refreshTable(sql, 'favorites', favorites);
}
