import { View } from 'react-native';
import { Path, Svg } from 'react-native-svg';
import { colors, useTheme, type ColorName, type Scheme } from '@/theme';
import { iconPaths, type IconName } from './iconPaths';

export type { IconName } from './iconPaths';

interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorName;
  scheme?: Scheme;
}

const DOTS: readonly IconName[] = ['other'];

export function Icon({ name, size = 24, color = 'ink', scheme }: IconProps) {
  const theme = useTheme();
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d={iconPaths[name]}
          fill="none"
          stroke={colors[scheme ?? theme.scheme][color]}
          strokeWidth={DOTS.includes(name) ? 4 : 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
