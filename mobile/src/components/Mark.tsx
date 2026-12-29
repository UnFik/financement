import { StyleSheet, View } from 'react-native';
import { colors as schemes, gap, useTheme, type Scheme } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

const SIZE = 18;

export function Mark({ text, scheme }: { text: string; scheme?: Scheme }) {
  const theme = useTheme();
  const colors = schemes[scheme ?? theme.scheme];
  return (
    <View style={styles.mark}>
      <View style={[styles.circle, { backgroundColor: colors.late }]}>
        <Icon name="attention" size={12} color="canvas" scheme={scheme} />
      </View>
      <AppText variant="detailCaption" style={[styles.text, { color: colors.late }]}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { flexDirection: 'row', alignItems: 'center', gap: gap.inline / 2 },
  circle: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: SIZE / 2,
  },
  text: { flexShrink: 1 },
});
