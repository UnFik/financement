import { useColorScheme } from 'react-native';
import { colors, type Scheme } from './colors';

export function useTheme() {
  const scheme: Scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, colors: colors[scheme] };
}
