import { StyleSheet, View } from 'react-native';
import { AmountText } from '@/components/AmountText';
import { AppText } from '@/components/AppText';
import { gap, useTheme, type ColorName } from '@/theme';

interface AmountBarProps {
  part: number;
  color: ColorName;
  height?: number;
}

interface AmountRowProps {
  label: string;
  amount: string;
  bar?: AmountBarProps;
}

export function AmountRow({ label, amount, bar }: AmountRowProps) {
  return (
    <View accessible accessibilityLabel={`${label}, ${amount}`} style={styles.row}>
      <View style={styles.texts}>
        <AppText color="muted">{label}</AppText>
        <AmountText variant="bodyLabel" style={styles.amount}>
          {amount}
        </AmountText>
      </View>
      {bar && <AmountBar {...bar} />}
    </View>
  );
}

export function AmountBar({ part, color, height = 10 }: AmountBarProps) {
  const { colors } = useTheme();
  const shape = { height, borderRadius: height / 2 };
  return (
    <View aria-hidden style={[styles.bar, shape, { backgroundColor: colors.track }]}>
      <View style={[shape, { width: `${part * 100}%`, backgroundColor: colors[color] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: gap.inline },
  texts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: gap.stack,
  },
  amount: { marginLeft: 'auto' },
  bar: { overflow: 'hidden' },
});
