import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { t } from '@/i18n';
import { dateNames } from '@/i18n/id';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';

interface WeekRowProps {
  days: readonly { readonly date: LocalDate; readonly count: number }[];
  today: LocalDate;
}

export function WeekRow({ days, today }: WeekRowProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.week}>
      {days.map(({ date, count }) => {
        const { day, weekday } = partsOf(date);
        const isToday = date === today;
        const color = isToday ? 'onPrimary' : 'ink';
        const background = isToday ? colors.primary : count > 0 ? colors.tint : undefined;
        const label = [
          t('home.weekDay', { weekday: dateNames.weekdays[weekday - 1]!, day }),
          isToday && t('home.weekToday'),
          count > 0 && t('home.dueCount', { number: count }),
        ];
        return (
          <View
            key={date}
            accessible
            accessibilityLabel={label.filter(Boolean).join(', ')}
            style={[styles.day, { backgroundColor: background }]}
          >
            <AppText variant="detailCaption" color={color}>
              {dateNames.shortWeekdays[weekday - 1]}
            </AppText>
            <AppText variant="bodyLabel" color={color}>
              {day}
            </AppText>
            <View
              style={[
                styles.dot,
                count > 0 && { backgroundColor: colors[isToday ? 'onPrimary' : 'focus'] },
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  week: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: margin.card,
    rowGap: gap.inline,
  },
  day: {
    flexGrow: 1,
    minWidth: touchTarget,
    alignItems: 'center',
    gap: gap.inline / 2,
    borderRadius: radius.tile,
    paddingVertical: gap.inline,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
