import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { t } from '@/i18n';
import { gap, inset, margin, radius, useTheme } from '@/theme';

const ARROW = 12;

export function FirstRecordHint() {
  const { colors } = useTheme();
  const background = { backgroundColor: colors.tint };
  return (
    <View style={styles.hint}>
      <View style={[styles.text, background]}>
        <AppText variant="detailStrong" style={styles.center}>
          {t('home.firstRecordHint')}
        </AppText>
      </View>
      <View style={[styles.arrow, background]} />
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    alignItems: 'center',
    paddingTop: gap.inline,
    paddingBottom: gap.stack,
    paddingHorizontal: margin.card,
  },
  text: {
    borderRadius: radius.tile,
    paddingHorizontal: inset.row,
    paddingVertical: gap.stack,
  },
  center: { textAlign: 'center' },
  arrow: {
    width: ARROW,
    height: ARROW,
    marginTop: -ARROW / 2,
    transform: [{ rotate: '45deg' }],
  },
});
