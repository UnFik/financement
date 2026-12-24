import { render, screen } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';
import { colors } from '@/theme';
import { Icon, type IconName } from './Icon';
import { iconPaths } from './iconPaths';

const pathProps = () => {
  const [path] = screen.container.queryAll((element) => element.type === 'RNSVGPath');
  return path?.props;
};

describe('Icon', () => {
  it.each(Object.keys(iconPaths) as IconName[])('draws %s', async (name) => {
    await render(<Icon name={name} />);
    expect(pathProps()).toMatchObject({ d: iconPaths[name] });
  });

  it('refuses an unknown name in the type check', () => {
    // @ts-expect-error
    const icon = <Icon name="unknown" />;
    expect(icon.props.name).toBe('unknown');
  });

  it('has the size and the colour of its props in light and dark', async () => {
    await render(<Icon name="add" size={40} color="alert" />);
    const light = pathProps()?.stroke;
    expect(screen.root).toHaveStyle({ width: 40, height: 40 });

    jest.mocked(useColorScheme).mockReturnValue('dark');
    await screen.rerender(<Icon name="add" size={40} color="alert" />);
    expect(pathProps()?.stroke).not.toEqual(light);
    expect(colors.light.alert).not.toBe(colors.dark.alert);
  });

  it('is silent for the screen reader', async () => {
    await render(<Icon name="add" />);
    expect(screen.root).not.toBeVisible();
  });
});
