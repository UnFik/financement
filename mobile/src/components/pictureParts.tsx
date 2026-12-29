import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme, type ColorName } from '@/theme';
import { iconPaths, type IconName } from './iconPaths';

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

interface PhoneProps {
  x: number;
  y?: number;
  width: number;
  hasSpeaker?: boolean;
}

export function Phone({ x, y = 116, width, hasSpeaker = true }: PhoneProps) {
  const { colors } = useTheme();
  return (
    <>
      <Rect
        x={x + 1.25}
        y={y + 1.25}
        width={width - 2.5}
        height={227.5}
        rx={22.75}
        fill={colors.canvas}
        stroke={colors.ink}
        strokeWidth={2.5}
      />
      {hasSpeaker && (
        <Rect x={x + width / 2 - 15} y={y + 10} width={30} height={5} rx={2.5} fill={colors.key} />
      )}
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

export type BadgeTone = Extract<
  ColorName,
  'alert' | 'focus' | 'late' | 'positive' | 'primary' | 'warm'
>;

interface BadgeProps {
  x: number;
  y: number;
  icon: IconName;
  tone: BadgeTone;
}

export function Badge({ x, y, icon, tone }: BadgeProps) {
  const { colors } = useTheme();
  const signColor = colors[tone === 'warm' ? 'late' : 'onPrimary'];
  return (
    <>
      <Circle cx={x} cy={y} r={27} fill={colors[tone]} stroke={colors.tint} strokeWidth={5} />
      <Sign x={x - 12} y={y - 12} icon={icon} color={signColor} />
    </>
  );
}

interface SignProps {
  x: number;
  y: number;
  icon: IconName;
  color: string;
  scale?: number;
}

export function Sign({ x, y, icon, color, scale = 1 }: SignProps) {
  return (
    <Path
      d={iconPaths[icon]}
      transform={`translate(${x} ${y}) scale(${scale})`}
      fill="none"
      stroke={color}
      strokeWidth={2.2 / scale}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

interface CloudProps {
  x: number;
  y: number;
  isFaint?: boolean;
}

export function Cloud({ x, y, isFaint = false }: CloudProps) {
  const { colors } = useTheme();
  return (
    <Path
      d="M28 72C10 72 0 61 0 47C0 34 10 24 24 24C29 9 42 0 57 0C76 0 89 13 91 30C104 31 112 40 112 52C112 64 103 72 91 72L28 72Z"
      transform={`translate(${x} ${y})`}
      fill={colors.canvas}
      stroke={colors[isFaint ? 'muted' : 'ink']}
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  );
}

export function Sparks() {
  const { colors } = useTheme();
  return (
    <Glyph
      path="M34 146L44 146M39 141L39 151M356 152L366 152M361 147L361 157"
      color={colors.focus}
      width={2.5}
    />
  );
}

const styles = StyleSheet.create({
  picture: { width: '100%', maxWidth: PICTURE_WIDTH, aspectRatio: 400 / 196 },
});
