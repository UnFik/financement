import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { partsOf } from '@/domain/localDate';
import { daysIn, type Period, type StartDayPreview } from '@/domain/period';
import { formatDateRange, t } from '@/i18n';
import { gap, inset, margin, radius, useTheme, type ColorName } from '@/theme';

const rangeOf = ({ start, end }: Period, format?: 'dayMonthYear') =>
  formatDateRange(partsOf(start), partsOf(end), format);

export function TransitionCard({ preview: { transition, next } }: { preview: StartDayPreview }) {
  const { colors } = useTheme();
  const parts: readonly { title: string; period: Period; color: ColorName }[] = [
    { title: t('settings.startDayTransition'), period: transition, color: 'gold' },
    { title: t('settings.startDayNext'), period: next, color: 'iris' },
  ];
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <View accessible>
        <AppText variant="detailCaption" color="muted">
          {t('settings.startDayTransitionPeriod')}
        </AppText>
        <AppText variant="titleItem">{rangeOf(transition, 'dayMonthYear')}</AppText>
      </View>
      <View aria-hidden style={styles.bar}>
        {parts.map(({ title, period, color }) => (
          <View
            key={title}
            style={[styles.segment, { flexGrow: daysIn(period), backgroundColor: colors[color] }]}
          />
        ))}
      </View>
      <View style={styles.legend}>
        {parts.map(({ title, period, color }) => {
          const range = rangeOf(period);
          const days = t('settings.startDayDays', { count: daysIn(period) });
          return (
            <View
              key={title}
              accessible
              accessibilityLabel={`${title}, ${range}, ${days}`}
              style={styles.entry}
            >
              <View style={[styles.dot, { backgroundColor: colors[color] }]} />
              <View style={styles.texts}>
                <AppText variant="detailCaption" color="muted">
                  {title}
                </AppText>
                <AppText variant="detailStrong">{range}</AppText>
                <AppText variant="detailCaption" color="muted">
                  {days}
                </AppText>
              </View>
            </View>
          );
        })}
      </View>
      <View style={[styles.line, { backgroundColor: colors.line }]} />
      <AppText variant="detailCaption" color="muted">
        {t('settings.startDayPastStays')}
      </AppText>
    </View>
  );
}

const DOT = 8;

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: inset.row,
    gap: gap.stack,
  },
  bar: { flexDirection: 'row', gap: 2 },
  segment: { flexBasis: 0, height: 10, borderRadius: 5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: gap.stack },
  entry: { flexGrow: 1, flexDirection: 'row', gap: gap.inline },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, marginTop: gap.inline },
  texts: { flexShrink: 1 },
  line: { height: 1 },
});
