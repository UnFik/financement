import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';
import type { IconTone } from '@/components/IconTile';
import type { BudgetUse } from '@/domain/budgets/budgetUse';
import { useTheme, type ColorName } from '@/theme';
import { isOver } from './budgetTexts';

interface BudgetBarProps {
  use: BudgetUse;
  tone?: IconTone;
}

const HEIGHT = 10;

const FILLS: Record<IconTone, ColorName> = {
  rose: 'rose',
  orange: 'gold',
  mint: 'mint',
  lilac: 'iris',
  grey: 'muted',
};

export function BudgetBar({ use, tone }: BudgetBarProps) {
  const { colors } = useTheme();
  const share = Math.min(use.percentage ?? 100, 100);
  return (
    <View aria-hidden style={[styles.track, { backgroundColor: colors.track }]}>
      {isOver(use) ? (
        <Svg width="100%" height={HEIGHT}>
          <Defs>
            <Pattern
              id="stripes"
              width={8}
              height={8}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <Line x1={0} y1={0} x2={0} y2={8} stroke={colors.canvas} strokeWidth={3} />
            </Pattern>
          </Defs>
          <Rect width="100%" height={HEIGHT} fill={colors.alert} />
          <Rect width="100%" height={HEIGHT} fill="url(#stripes)" />
        </Svg>
      ) : (
        <View
          style={[
            styles.fill,
            { width: `${share}%`, backgroundColor: colors[tone ? FILLS[tone] : 'primary'] },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: HEIGHT, borderRadius: HEIGHT / 2, overflow: 'hidden' },
  fill: { height: HEIGHT, borderRadius: HEIGHT / 2 },
});
