import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/ListRow';
import { SectionHeading } from '@/components/SectionHeading';
import { skippedPeriods, type RoutineData, type RoutinePeriod } from '@/domain/bills/routines';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney } from '@/domain/money';
import { formatDate, t } from '@/i18n';
import { gap, margin } from '@/theme';
import { dayText } from './routineViews';

interface SkippedPeriodsProps {
  routine: RoutineData;
  today: LocalDate;
  isBusy: boolean;
  onTakeBack: (period: RoutinePeriod) => void;
}

export function SkippedPeriods({ routine, today, isBusy, onTakeBack }: SkippedPeriodsProps) {
  const periods = skippedPeriods(routine, today);
  if (periods.length === 0) return null;
  return (
    <View style={styles.group}>
      <SectionHeading title={t('routines.skipped')} />
      {periods.map((period) => {
        const date = formatDate(partsOf(period.date), 'dayLongMonthYear');
        return (
          <View key={period.key}>
            <ListRow
              title={dayText(period.date, today)}
              detail={t('routines.skippedDetail')}
              icon="next"
              accessibilityLabel={t('routines.skippedLabel', { date })}
            />
            <View style={styles.action}>
              <Button
                label={t('routines.takeBack')}
                accessibilityLabel={t('routines.takeBackLabel', {
                  name: period.name,
                  date,
                  amount: formatMoney(period.amount),
                })}
                variant="text"
                isCompact
                isBusy={isBusy}
                onPress={() => onTakeBack(period)}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: gap.inline },
  action: { alignItems: 'flex-end', paddingHorizontal: margin.row },
});
