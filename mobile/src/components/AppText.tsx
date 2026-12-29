import type { ComponentProps } from 'react';
import { Text } from 'react-native';
import { textStyles, useTheme, type ColorName, type TextStyleName } from '@/theme';

interface AppTextProps extends ComponentProps<typeof Text> {
  variant?: TextStyleName;
  color?: ColorName;
}

export function AppText({ variant = 'bodyRegular', color = 'ink', style, ...props }: AppTextProps) {
  const { colors } = useTheme();
  return <Text {...props} style={[textStyles[variant], { color: colors[color] }, style]} />;
}
