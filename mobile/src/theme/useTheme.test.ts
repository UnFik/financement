import { renderHook } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';
import { colors } from './colors';
import { useTheme } from './useTheme';

describe('useTheme', () => {
  it.each([
    ['light', 'light'],
    ['dark', 'dark'],
    [null, 'light'],
  ] as const)('gives for the phone setting %s the %s colours', async (setting, scheme) => {
    jest.mocked(useColorScheme).mockReturnValue(setting);
    const { result } = await renderHook(() => useTheme());
    expect(result.current).toEqual({ scheme, colors: colors[scheme] });
  });
});
