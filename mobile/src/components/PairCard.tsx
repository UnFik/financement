import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { gap, margin, radius, useTheme } from '@/theme';
import { AppText } from './AppText';
import { isLargeText } from '@/components/largeText';

interface PairValue {
  readonly label: string;
  readonly value: string;
}

interface PairCardProps {
  background?: 'surface' | 'canvas';
  values: readonly [PairValue, PairValue];
}

export function PairCard({ background = 'surface', values }: PairCardProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const isStacked = isLargeText(fontScale);
  return (
    <View style={[styles.card, { backgroundColor: colors[background] }, !isStacked && styles.row]}>
      {values.map(({ label, value }, index) => (
        <View
          key={label}
          accessible
          accessibilityLabel={`${label}, ${value}`}
          style={[
            styles.part,
            !isStacked && styles.half,
            index > 0 && { borderColor: colors.line },
            index > 0 && (isStacked ? styles.lineAbove : styles.lineBefore),
          ]}
        >
          <AppText variant="detailCaption" color="muted">
            {label}
          </AppText>
          <AppText variant="bodyStrong">{value}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: margin.card,
    gap: gap.stack,
  },
  row: { flexDirection: 'row' },
  part: { gap: gap.inline / 2 },
  half: { flex: 1 },
  lineAbove: { borderTopWidth: 1, paddingTop: gap.stack },
  lineBefore: { borderLeftWidth: 1, paddingLeft: gap.stack },
});
