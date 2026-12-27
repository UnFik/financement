import type { Favorite } from '@/data/types';
import { countThatFits, keepOrder } from './favoriteOrder';

const favorite = (id: string, name = id): Favorite => ({ id, type: 'expense', name });
const namesOf = (favorites: readonly Favorite[]) => favorites.map(({ name }) => name);

describe('order of the favorites while a form is open', () => {
  it('R-3.3: keeps the start order when a different favorite is the last used one', () => {
    const now = [favorite('Bensin'), favorite('Kopi'), favorite('Parkir')];
    expect(namesOf(keepOrder(now, ['Kopi', 'Parkir', 'Bensin']))).toEqual([
      'Kopi',
      'Parkir',
      'Bensin',
    ]);
  });

  it('R-3.3: puts a new favorite first, renames in place and removes a deleted one', () => {
    const now = [favorite('Pulsa'), favorite('Kopi', 'Kopi pagi'), favorite('Bensin')];
    expect(namesOf(keepOrder(now, ['Bensin', 'Parkir', 'Kopi']))).toEqual([
      'Pulsa',
      'Bensin',
      'Kopi pagi',
    ]);
  });
});

describe('number of favorites in the rows', () => {
  const row = { width: 358, space: 8 };

  it.each([
    { rows: 2, widths: [84, 102, 145, 94], count: 4 },
    { rows: 2, widths: Array.from({ length: 10 }, () => 100), count: 5 },
    { rows: 1, widths: Array.from({ length: 10 }, () => 100), count: 2 },
    { rows: 1, widths: [220, 100], count: 1 },
    { rows: 1, widths: [300, 100], count: 0 },
    { rows: 2, widths: [], count: 0 },
  ])('R-3.3: $count of the widths $widths fit in $rows rows', ({ rows, widths, count }) => {
    expect(countThatFits(widths, 130, { ...row, rows })).toBe(count);
  });
});
