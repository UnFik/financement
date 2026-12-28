import { Pressable, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatDay, t } from '@/i18n';
import { gap, radius, touchTarget, useTheme } from '@/theme';

interface EntryDateProps {
  date: LocalDate;
  today: LocalDate;
  onPress: () => void;
}

export function EntryDate({ date, today, onPress }: EntryDateProps) {
  const { colors } = useTheme();
  const day =
    date === today
      ? t('recordEntry.scopeToday')
      : formatDay(partsOf(date), partsOf(today), 'shortWeekday');
  const text = t('recordEntry.scope', { date: day });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityHint={t('recordEntry.dateChange')}
      onPress={onPress}
      style={({ pressed }) => [styles.date, pressed && { backgroundColor: colors.tint }]}
    >
      <AppText color="muted" style={styles.text}>
        {text}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  date: {
    minHeight: touchTarget,
    justifyContent: 'center',
    borderRadius: radius.tile,
    paddingHorizontal: gap.stack,
  },
  text: { textAlign: 'center' },
});
