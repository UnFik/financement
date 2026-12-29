import { levelFor, SIZE_LEVELS } from './contentSize';

describe('levelFor', () => {
  it('SINK-14: gives the smallest level that is sufficient', () => {
    expect(levelFor(1)).toBe(2048);
    for (const [i, level] of SIZE_LEVELS.entries()) {
      expect(levelFor(level)).toBe(level);
      expect(levelFor(level + 1)).toBe(SIZE_LEVELS[i + 1] ?? null);
    }
  });
});
