import { render, screen } from '@testing-library/react-native';
import { colors } from '@/theme';
import { categoryIconChoices, categoryIconTones, isCategoryIconName } from './categoryIcons';
import { IconTile } from './IconTile';

describe('categoryIcons', () => {
  it('CAT-7: gives the fixed list of the icon page, without double names', () => {
    expect(categoryIconChoices).toHaveLength(16);
    expect(new Set(categoryIconChoices).size).toBe(16);
    expect(categoryIconChoices[0]).toBe('category');
  });

  it('knows the names from the database', () => {
    expect(['sport', 'salary', 'fee'].every(isCategoryIconName)).toBe(true);
    expect(['add', 'toString', ''].some(isCategoryIconName)).toBe(false);
  });

  it('draws a tile in the tone of the category', async () => {
    await render(<IconTile name="shopping" tone={categoryIconTones.shopping} />);
    expect(screen.root).toHaveStyle({ width: 44, backgroundColor: colors.light.goldTile });
  });
});
