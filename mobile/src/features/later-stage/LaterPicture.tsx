import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme';

const dots = [
  [122, 38],
  [60, 101],
  [186, 101],
  [122, 164],
] as const;

export function LaterPicture() {
  const { colors } = useTheme();
  return (
    <View aria-hidden>
      <Svg width={240} height={226} viewBox="0 0 240 226">
        <Rect width={240} height={226} rx={113} fill={colors.tint} />
        <Rect x={36} y={212} width={168} height={10} rx={5} fill={colors.key} />
        <Circle
          cx={122}
          cy={100}
          r={75}
          fill={colors.canvas}
          stroke={colors.ink}
          strokeWidth={2.5}
        />
        {dots.map(([x, y]) => (
          <Circle key={`${x} ${y}`} cx={x} cy={y} r={4} fill={colors.gold} />
        ))}
        <Path
          d="M122 52L122 100L152 118"
          fill="none"
          stroke={colors.ink}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle
          cx={182}
          cy={176}
          r={25.5}
          fill={colors.late}
          stroke={colors.tint}
          strokeWidth={5}
        />
        <Path
          d="M174 165L174 187M190 165L190 187"
          stroke={colors.onPrimary}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <Path
          d="M23 63L23 75M17 69L29 69M221 55L221 67M215 61L227 61"
          stroke={colors.focus}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
