import { Text, type TextProps } from 'react-native';
import { textStyles, useTheme, type ColorName, type TextStyleName } from '@/theme';

interface AppTextProps extends TextProps {
  variant?: TextStyleName;
  color?: ColorName;
}

export function AppText({ variant = 'bodyRegular', color = 'ink', style, ...props }: AppTextProps) {
  const { colors } = useTheme();
  return <Text {...props} style={[textStyles[variant], { color: colors[color] }, style]} />;
}
