import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme';

const PICTURE_WIDTH = 440;
const VISIBLE_PART = '0 108 400 196';

export function Picture({ children }: { children: ReactNode }) {
  return (
    <View aria-hidden style={styles.picture}>
      <Svg width="100%" height="100%" viewBox={VISIBLE_PART}>
        {children}
      </Svg>
    </View>
  );
}

export function Phone({ x, width }: { x: number; width: number }) {
  const { colors } = useTheme();
  return (
    <>
      <Rect
        x={x + 1.25}
        y={117.25}
        width={width - 2.5}
        height={227.5}
        rx={22.75}
        fill={colors.canvas}
        stroke={colors.ink}
        strokeWidth={2.5}
      />
      <Rect x={x + width / 2 - 15} y={126} width={30} height={5} rx={2.5} fill={colors.key} />
    </>
  );
}

interface CoinProps {
  x: number;
  y: number;
  size: number;
  color: 'mint' | 'gold' | 'iris';
}

export function Coin({ x, y, size, color }: CoinProps) {
  const { colors } = useTheme();
  const height = size * 0.72;
  return (
    <>
      <Circle
        cx={x}
        cy={y}
        r={size - 3}
        fill={colors.canvas}
        stroke={colors[color]}
        strokeWidth={6}
      />
      <Rect
        x={x - 2.5}
        y={y - height / 2}
        width={5}
        height={height}
        rx={2.5}
        fill={colors[color]}
      />
    </>
  );
}

export function Glyph({ path, color, width = 2 }: { path: string; color: string; width?: number }) {
  return (
    <Path
      d={path}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

const styles = StyleSheet.create({
  picture: { width: '100%', maxWidth: PICTURE_WIDTH, aspectRatio: 400 / 196 },
});
