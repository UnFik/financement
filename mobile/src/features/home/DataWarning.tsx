import { Pressable, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { t } from '@/i18n';
import { gap, inset, margin, radius, touchTarget, useTheme } from '@/theme';

export function DataWarning({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('home.dataWarning')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.warning,
        { backgroundColor: colors[pressed ? 'key' : 'warm'] },
      ]}
    >
      <Icon name="warning" color="late" />
      <AppText variant="detailMuted" style={styles.text}>
        {t('home.dataWarning')}
      </AppText>
      <Icon name="forward" color="muted" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  warning: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: inset.row,
  },
  text: { flex: 1 },
});
