import { render, screen } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';
import { colors } from '@/theme';
import { IconTile } from './IconTile';

const glyphColor = () => {
  const [path] = screen.container.queryAll((element) => element.type === 'RNSVGPath');
  return path?.props.stroke;
};

describe('IconTile', () => {
  it.each([
    ['rose', 'roseTile', 'alert'],
    ['orange', 'goldTile', 'late'],
    ['mint', 'mintTile', 'positive'],
    ['lilac', 'irisTile', 'focus'],
  ] as const)(
    'keeps the %s tile and its icon the same in light and dark',
    async (tone, tile, icon) => {
      await render(<IconTile name="food" tone={tone} />);
      expect(screen.root).toHaveStyle({ backgroundColor: colors.light[tile] });
      const light = glyphColor();

      jest.mocked(useColorScheme).mockReturnValue('dark');
      await screen.rerender(<IconTile name="food" tone={tone} />);
      expect(screen.root).toHaveStyle({ backgroundColor: colors.dark[tile] });
      expect(glyphColor()).toEqual(light);
      expect(light).toBeDefined();
      expect(colors.light[icon]).not.toBe(colors.dark[icon]);
    },
  );
});
