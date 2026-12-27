import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { IconTile } from '@/components/IconTile';
import { gap, inset, margin, radius, useTheme } from '@/theme';

export function NoRecords({ title, text }: { title: string; text: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${title}. ${text}`}
      style={[styles.card, { backgroundColor: colors.surface }]}
    >
      <IconTile name="add" />
      <View style={styles.texts}>
        <AppText variant="bodyStrong" style={styles.center}>
          {title}
        </AppText>
        <AppText variant="detailMuted" color="muted" style={styles.center}>
          {text}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: gap.stack,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: inset.page,
  },
  texts: { alignSelf: 'stretch', gap: gap.inline / 2 },
  center: { textAlign: 'center' },
});
