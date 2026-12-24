import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, useColorScheme } from 'react-native';
import { colors } from '@/theme';
import { Button, type ButtonVariant } from './Button';

const button = () => screen.getByRole('button', { name: 'Simpan' });

describe('Button', () => {
  it('calls its action one time for each tap', async () => {
    const onPress = jest.fn();
    await render(<Button label="Simpan" onPress={onPress} />);
    await fireEvent.press(button());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('CAT-8: ignores a tap when it is busy, and says that it is busy', async () => {
    const onPress = jest.fn();
    await render(<Button label="Simpan" onPress={onPress} isBusy />);
    await fireEvent.press(button());
    expect(onPress).not.toHaveBeenCalled();
    expect(button()).toBeBusy();
    expect(button()).toBeDisabled();
  });

  it('ignores a tap when it is off', async () => {
    const onPress = jest.fn();
    await render(<Button label="Simpan" onPress={onPress} isDisabled />);
    await fireEvent.press(button());
    expect(onPress).not.toHaveBeenCalled();
    expect(button()).toBeDisabled();
    expect(button()).not.toBeBusy();
  });

  it.each([false, true])(
    'AKSES-1: is 48 or more in height, also compact: %s',
    async (isCompact) => {
      await render(<Button label="Simpan" onPress={jest.fn()} isCompact={isCompact} />);
      const { minHeight, height } = StyleSheet.flatten(button().props.style);
      expect(minHeight).toBeGreaterThanOrEqual(48);
      expect(height).toBeUndefined();
    },
  );

  it.each([
    ['main', 'primary', 'onPrimary'],
    ['second', 'surface', 'ink'],
    ['danger', 'alert', 'onPrimary'],
  ] as const satisfies readonly (readonly [ButtonVariant, string, string])[])(
    'has the colours of a %s button in light and dark',
    async (variant, background, text) => {
      for (const scheme of ['light', 'dark'] as const) {
        jest.mocked(useColorScheme).mockReturnValue(scheme);
        const { unmount } = await render(
          <Button label="Simpan" onPress={jest.fn()} variant={variant} />,
        );
        expect(button()).toHaveStyle({ backgroundColor: colors[scheme][background] });
        expect(screen.getByText('Simpan')).toHaveStyle({ color: colors[scheme][text] });
        await unmount();
      }
    },
  );
});
