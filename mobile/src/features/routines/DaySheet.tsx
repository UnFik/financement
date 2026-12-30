import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { t } from '@/i18n';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';

const DAYS_IN_WEEK = 7;
const LONGEST_MONTH = 31;

const weeks = Array.from({ length: Math.ceil(LONGEST_MONTH / DAYS_IN_WEEK) }, (_, week) =>
  Array.from({ length: DAYS_IN_WEEK }, (__, position) => week * DAYS_IN_WEEK + position + 1),
);

interface DaySheetProps {
  isOpen: boolean;
  value: number;
  onSave: (day: number) => void;
  onClose: () => void;
}

export function DaySheet({ isOpen, onClose, ...content }: DaySheetProps) {
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={onClose}
      outside={{ label: t('common.close'), onPress: onClose }}
    >
      <Days {...content} />
    </Sheet>
  );
}

function Days({ value, onSave }: Pick<DaySheetProps, 'value' | 'onSave'>) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState(value);
  return (
    <>
      <View style={styles.texts}>
        <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
          {t('routines.schedule')}
        </AppText>
        <AppText variant="detailCaption" color="muted" style={styles.center}>
          {t('routines.dayText')}
        </AppText>
      </View>
      <View style={styles.grid}>
        {weeks.map((week) => (
          <View key={week[0]} style={styles.row}>
            {week.map((day) =>
              day > LONGEST_MONTH ? (
                <View key={day} style={styles.empty} />
              ) : (
                <Pressable
                  key={day}
                  accessibilityRole="radio"
                  accessibilityLabel={t('routines.day', { day })}
                  aria-selected={day === selected}
                  aria-checked={day === selected}
                  onPress={() => setSelected(day)}
                  style={[styles.cell, day === selected && { backgroundColor: colors.primary }]}
                >
                  <AppText
                    variant="bodyLabel"
                    color={day === selected ? 'onPrimary' : 'ink'}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {String(day)}
                  </AppText>
                </Pressable>
              ),
            )}
          </View>
        ))}
      </View>
      <AppText variant="detailCaption" color="muted" style={styles.center}>
        {t('routines.dayNote')}
      </AppText>
      <View style={styles.texts}>
        <Button label={t('routines.dayUse', { day: selected })} onPress={() => onSave(selected)} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: margin.button },
  center: { textAlign: 'center' },
  grid: { paddingHorizontal: gap.stack, gap: gap.inline / 2 },
  row: { flexDirection: 'row' },
  empty: { flex: 1 },
  cell: {
    flex: 1,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
  },
});
