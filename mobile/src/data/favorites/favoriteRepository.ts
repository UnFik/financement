import type { DataContext } from '@/data/context';
import type { Sql } from '@/data/database/types';
import { saveHistory } from '@/data/records/history';
import { prepareItem } from '@/data/sync/prepare';
import { refreshFavoriteNames } from '@/data/sync/shownNames';
import type { EntryType, Favorite } from '@/data/types';
import { DomainError } from '@/domain/errors';
import { throwProblems } from '@/domain/records/inputError';
import { cleanName, nameProblem } from '@/domain/records/names';

interface FavoriteRow {
  id: string;
  record_type: EntryType;
  name: string;
  created_at: number;
  updated_at: number;
  last_used_at: number;
  shown_name: string | null;
}

export type FavoriteLists = Readonly<Record<EntryType, readonly Favorite[]>>;

const findFavorite = (sql: Sql, id: string) =>
  sql.first<FavoriteRow>('SELECT * FROM favorites WHERE id = ?', [id]);

async function readFavorite(sql: Sql, id: string): Promise<FavoriteRow> {
  const row = await findFavorite(sql, id);
  if (!row) throw new DomainError('favorite_not_found');
  return row;
}

async function checkName(sql: Sql, { id, type, name }: Favorite) {
  const others = await sql.all<{ name: string }>(
    'SELECT COALESCE(shown_name, name) AS name FROM favorites WHERE record_type = ? AND id <> ?',
    [type, id],
  );
  throwProblems({
    name: nameProblem(
      name,
      others.map((other) => other.name),
    ),
  });
}

async function nextUse(sql: Sql, context: DataContext, type: EntryType): Promise<number> {
  const row = await sql.first<{ latest: number | null }>(
    'SELECT MAX(last_used_at) AS latest FROM favorites WHERE record_type = ?',
    [type],
  );
  return Math.max(context.now(), (row?.latest ?? 0) + 1);
}

async function updateFavorite(
  sql: Sql,
  context: DataContext,
  before: FavoriteRow,
  values: Partial<Pick<FavoriteRow, 'name' | 'last_used_at'>>,
) {
  const after = { ...before, ...values, updated_at: context.now() };
  await sql.run('UPDATE favorites SET name = ?, last_used_at = ?, updated_at = ? WHERE id = ?', [
    after.name,
    after.last_used_at,
    after.updated_at,
    after.id,
  ]);
  await saveHistory(sql, context, { entity: 'favorite', id: before.id, before, after });
  if (values.name !== undefined) await refreshFavoriteNames(sql);
}

export async function listFavorites({ database }: DataContext): Promise<FavoriteLists> {
  const rows = await database.all<FavoriteRow>(
    'SELECT * FROM favorites ORDER BY last_used_at DESC, id DESC',
  );
  const listOf = (type: EntryType) =>
    rows
      .filter(({ record_type }) => record_type === type)
      .map(({ id, name, shown_name: shownName }) => ({ id, type, name: shownName ?? name }));
  return {
    expense: listOf('expense'),
    income: listOf('income'),
    transfer: listOf('transfer'),
  };
}

export function addFavorite(context: DataContext, favorite: Favorite): Promise<void> {
  return context.database.write(async (sql) => {
    if (await findFavorite(sql, favorite.id)) return;
    await checkName(sql, favorite);
    const { id, type, name } = favorite;
    const now = context.now();
    const after: Omit<FavoriteRow, 'shown_name'> = {
      id,
      record_type: type,
      name: cleanName(name),
      created_at: now,
      updated_at: now,
      last_used_at: await nextUse(sql, context, type),
    };
    await sql.run(
      `INSERT INTO favorites (id, record_type, name, created_at, updated_at, last_used_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      Object.values(after),
    );
    await saveHistory(sql, context, { entity: 'favorite', id, before: null, after });
    await refreshFavoriteNames(sql);
  });
}

export function renameFavorite(
  context: DataContext,
  { id, name }: Pick<Favorite, 'id' | 'name'>,
): Promise<void> {
  return context.database.write(async (sql) => {
    const row = await readFavorite(sql, id);
    await checkName(sql, { id, type: row.record_type, name });
    const newName = cleanName(name);
    if (newName !== cleanName(row.shown_name ?? row.name))
      await updateFavorite(sql, context, row, { name: newName });
  });
}

export function selectFavorite(context: DataContext, id: string): Promise<void> {
  return context.database.write(async (sql) => {
    const row = await readFavorite(sql, id);
    const last_used_at = await nextUse(sql, context, row.record_type);
    await updateFavorite(sql, context, row, { last_used_at });
  });
}

export function deleteFavorite(context: DataContext, id: string): Promise<void> {
  return context.database.write(async (sql) => {
    const before = await findFavorite(sql, id);
    if (!before) return;
    await sql.run('DELETE FROM favorites WHERE id = ?', [id]);
    await saveHistory(sql, context, { entity: 'favorite', id, before, after: null });
    await prepareItem(sql, context, { type: 'favorite', id });
    await refreshFavoriteNames(sql);
  });
}
