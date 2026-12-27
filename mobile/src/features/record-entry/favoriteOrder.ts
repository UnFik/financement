import type { Favorite } from '@/data/types';

export function keepOrder(
  favorites: readonly Favorite[],
  order: readonly string[],
): readonly Favorite[] {
  const added = favorites.filter(({ id }) => !order.includes(id));
  const known = order.flatMap((id) => favorites.filter((favorite) => favorite.id === id));
  return [...added, ...known];
}

interface ChipSpace {
  readonly width: number;
  readonly space: number;
  readonly rows: number;
}

export function countThatFits(
  widths: readonly number[],
  lastWidth: number,
  { width, space, rows }: ChipSpace,
): number {
  for (let count = widths.length; count > 0; count -= 1) {
    if (rowsOf([...widths.slice(0, count), lastWidth], width, space) <= rows) return count;
  }
  return 0;
}

function rowsOf(widths: readonly number[], width: number, space: number) {
  let rows = 1;
  let used = 0;
  for (const next of widths) {
    if (used > 0 && used + next > width) {
      rows += 1;
      used = 0;
    }
    used += next + space;
  }
  return rows;
}
