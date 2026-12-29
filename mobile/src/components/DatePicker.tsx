import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { daysInMonth, localDate, partsOf, type LocalDate } from '@/domain/localDate';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { formatDate, formatDay, t } from '@/i18n';
import { dateNames } from '@/i18n/id';
import { gap, inset, margin, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Sheet } from './Sheet';

interface CalendarProps {
  title?: string;
  text?: string;
  value: LocalDate;
  today: LocalDate;
  earliest?: LocalDate;
  latest?: LocalDate;
  onSelect: (date: LocalDate) => void;
}

export interface DatePickerProps extends CalendarProps {
  isOpen: boolean;
  onClose: () => void;
}

const DAYS_IN_WEEK = 7;
const CALENDAR_WIDTH = 360;
const DAY_RADIUS = 16;

export function DatePicker({ isOpen, onClose, ...calendar }: DatePickerProps) {
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={onClose}
      outside={{ label: t('common.close'), onPress: onClose }}
    >
      <Calendar {...calendar} />
    </Sheet>
  );
}

function Calendar({
  title = t('recordEntry.dateTitle'),
  text = t('recordEntry.dateText'),
  value,
  today,
  earliest,
  latest = today,
  onSelect,
}: CalendarProps) {
  const last = earlier(latest, today);
  const [draft, setDraft] = useState(value);
  const [month, setMonth] = useState(() => firstOfMonth(earlier(value, last)));
  const chosen = earliest && draft < earliest ? earliest : earlier(draft, last);
  const previousMonth = moveMonth(month, -1);
  const nextMonth = moveMonth(month, 1);
  const monthName = formatDate(partsOf(month), 'monthYear');
  useAnnouncement(monthName, { interrupts: true });

  return (
    <>
      <View style={styles.texts}>
        <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
          {title}
        </AppText>
        <AppText variant="detailCaption" color="muted" style={styles.center}>
          {text}
        </AppText>
      </View>
      <View style={styles.calendar}>
        <View style={styles.month}>
          <View style={styles.side}>
            {(!earliest || month > earliest) && (
              <IconButton
                icon="back"
                label={t('recordEntry.datePreviousMonth')}
                onPress={() => setMonth(previousMonth)}
              />
            )}
          </View>
          <AppText variant="titleItem" accessibilityLiveRegion="polite" style={styles.monthName}>
            {monthName}
          </AppText>
          <View style={styles.side}>
            {nextMonth <= last && (
              <IconButton
                icon="forward"
                label={t('recordEntry.dateNextMonth')}
                onPress={() => setMonth(nextMonth)}
              />
            )}
          </View>
        </View>
        <View aria-hidden style={styles.week}>
          {dateNames.shortWeekdays.map((name) => (
            <View key={name} style={styles.cell}>
              <AppText
                variant="detailCaption"
                color="muted"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={styles.center}
              >
                {name}
              </AppText>
            </View>
          ))}
        </View>
        {weeksOf(month).map((week, index) => (
          <View key={index} style={styles.week}>
            {week.map((date, position) => (
              <View key={position} style={styles.cell}>
                {date && (
                  <Day
                    date={date}
                    isToday={date === today}
                    isSelected={date === chosen}
                    isDisabled={date > last || (earliest !== undefined && date < earliest)}
                    onPress={() => setDraft(date)}
                  />
                )}
              </View>
            ))}
          </View>
        ))}
      </View>
      <View style={styles.footer}>
        <Button
          label={t('recordEntry.dateUse', {
            date: formatDay(partsOf(chosen), partsOf(today), 'dayLongMonth'),
          })}
          onPress={() => onSelect(chosen)}
        />
      </View>
    </>
  );
}

interface DayProps {
  date: LocalDate;
  isToday: boolean;
  isSelected: boolean;
  isDisabled: boolean;
  onPress: () => void;
}

function Day({ date, isToday, isSelected, isDisabled, onPress }: DayProps) {
  const { colors } = useTheme();
  const parts = partsOf(date);
  const label = [
    formatDate(parts, 'weekdayYear'),
    isToday && t('recordEntry.dateToday'),
    isSelected && t('recordEntry.dateSelected'),
  ]
    .filter(Boolean)
    .join(', ');
  const color = isSelected ? 'onPrimary' : isDisabled ? 'muted' : 'ink';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-selected={isSelected}
      aria-disabled={isDisabled}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.day,
        pressed && { backgroundColor: colors.tint },
        isToday && { borderColor: colors.focus },
        isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
      ]}
    >
      <AppText variant="bodyLabel" color={color}>
        {parts.day}
      </AppText>
    </Pressable>
  );
}

const earlier = (first: LocalDate, second: LocalDate) => (first < second ? first : second);

function firstOfMonth(date: LocalDate) {
  const { year, month } = partsOf(date);
  return localDate(year, month, 1);
}

function moveMonth(date: LocalDate, step: 1 | -1) {
  const { year, month } = partsOf(date);
  if (step === 1) return month === 12 ? localDate(year + 1, 1, 1) : localDate(year, month + 1, 1);
  return month === 1 ? localDate(year - 1, 12, 1) : localDate(year, month - 1, 1);
}

function weeksOf(firstDay: LocalDate) {
  const { year, month, weekday } = partsOf(firstDay);
  const emptyDays = weekday - 1;
  const days = daysInMonth(year, month);
  const weekCount = Math.ceil((emptyDays + days) / DAYS_IN_WEEK);
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: DAYS_IN_WEEK }, (_, position) => {
      const day = week * DAYS_IN_WEEK + position - emptyDays + 1;
      return day >= 1 && day <= days ? localDate(year, month, day) : undefined;
    }),
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: inset.page },
  center: { textAlign: 'center' },
  calendar: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: CALENDAR_WIDTH + 2 * gap.stack,
    gap: gap.inline / 2,
    paddingHorizontal: gap.stack,
  },
  month: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  monthName: { flex: 1, textAlign: 'center' },
  side: { width: touchTarget },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  day: {
    width: '100%',
    maxWidth: touchTarget,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: 'transparent',
    borderRadius: DAY_RADIUS,
    borderWidth: 2,
  },
  footer: { paddingHorizontal: margin.button },
});
