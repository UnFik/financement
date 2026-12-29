import { encodeQR } from 'qr';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors as schemes, margin, radius, useTheme } from '@/theme';
import { Icon } from './Icon';

interface QrCardProps {
  text: string | null;
  isOld: boolean;
  label: string;
}

const SIZE = 240;
const MARK = 76;
const paper = schemes.light.canvas;

function pathOf(text: string) {
  const rows = encodeQR(text, 'raw', { ecc: 'medium', border: 1 });
  const squares = rows.flatMap((row, y) =>
    row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : [])),
  );
  return { size: rows.length, path: squares.join('') };
}

export function QrCard({ text, isOld, label }: QrCardProps) {
  const { colors } = useTheme();
  const qr = text === null ? null : pathOf(text);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.card, { backgroundColor: paper, borderColor: colors.line }]}
    >
      <View style={styles.picture}>
        {qr && (
          <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${qr.size} ${qr.size}`}>
            <Path d={qr.path} fill={isOld ? schemes.light.key : schemes.light.ink} />
          </Svg>
        )}
        {isOld && (
          <View style={[styles.mark, { backgroundColor: colors.warm }]}>
            <Icon name="clock" size={32} color="late" />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    borderRadius: radius.card,
    borderWidth: 1,
    marginHorizontal: margin.card,
    padding: margin.row,
  },
  picture: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  mark: {
    position: 'absolute',
    width: MARK,
    height: MARK,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MARK / 2,
  },
});
