import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { IconTile } from '@/components/IconTile';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatDate, t } from '@/i18n';
import { gap, inset, margin, radius, useTheme } from '@/theme';

export function LockedScreenExample({ date }: { date: LocalDate }) {
  const { colors } = useTheme();
  const day = formatDate(partsOf(date), 'weekday');
  const time = t('reminders.exampleTime');
  const now = t('reminders.exampleNow');
  const title = t('reminders.title');
  const text = t('reminders.text');
  return (
    <View
      accessible
      accessibilityLabel={[day, time, title, now, text].join(', ')}
      style={[styles.screen, { backgroundColor: colors.tint }]}
    >
      <View style={styles.clock}>
        <AppText variant="detailStrong">{day}</AppText>
        <AppText variant="titlePage">{time}</AppText>
      </View>
      <View style={[styles.notification, { backgroundColor: colors.surface }]}>
        <IconTile name="bell" tone="lilac" />
        <View style={styles.texts}>
          <View style={styles.heading}>
            <AppText variant="bodyLabel" style={styles.title}>
              {title}
            </AppText>
            <AppText variant="detailCaption" color="muted">
              {now}
            </AppText>
          </View>
          <AppText variant="detailCaption" color="muted">
            {text}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: inset.page,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: inset.row,
  },
  clock: { alignItems: 'center', gap: gap.inline },
  notification: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    borderRadius: radius.card,
    padding: inset.row,
  },
  texts: { flex: 1 },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: gap.inline,
  },
  title: { flexShrink: 1 },
});
