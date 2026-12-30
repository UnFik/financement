import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import type { BillSchedule } from '@/data/bills/bills';
import { addMonths, dayInMonth, monthOf } from '@/domain/bills/schedule';
import { daysInMonth, localDate, partsOf, type LocalDate } from '@/domain/localDate';
import { formatDate, t } from '@/i18n';
import { dateNames } from '@/i18n/id';
import { gap, margin, touchTarget } from '@/theme';
import { DayCell } from './DayCell';
import { PanelTitle } from './PanelTitle';

interface DateStepProps {
  kind: BillSchedule['kind'];
  value: BillSchedule;
  today: LocalDate;
  onSave: (value: BillSchedule) => void;
}

const DAYS_IN_WEEK = 7;
const MONTH_COLUMNS = 4;
const LONGEST_MONTH = 31;
const LEAP_YEAR = 2028;

const numbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

function rowsOf<Item>(items: readonly Item[], length: number): Item[][] {
  return Array.from({ length: Math.ceil(items.length / length) }, (_, row) =>
    items.slice(row * length, (row + 1) * length),
  );
}

export function DateStep({ kind, ...props }: DateStepProps) {
  if (kind === 'once') return <OnceDate {...props} />;
  if (kind === 'monthly') return <MonthlyDate {...props} />;
  return <YearlyDate {...props} />;
}

type StepProps = Omit<DateStepProps, 'kind'>;

function MonthlyDate({ value, today, onSave }: StepProps) {
  const [day, setDay] = useState(value.kind === 'once' ? partsOf(value.date).day : value.day);
  return (
    <>
      <PanelTitle title={t('billForm.dateTitle')} text={t('billForm.dateMonthlyText')} />
      <Days count={LONGEST_MONTH} selected={day} onSelect={setDay} />
      <AppText variant="detailCaption" color="muted" style={styles.note}>
        {t('billForm.dateMonthlyNote')}
      </AppText>
      <Use
        label={t('billForm.dateMonthlyUse', { day })}
        onPress={() => onSave({ kind: 'monthly', day })}
      />
    </>
  );
}

function startOfYearly(value: BillSchedule, today: LocalDate) {
  if (value.kind === 'yearly') return { month: value.month, day: value.day };
  const { month, day } = partsOf(value.kind === 'once' ? value.date : today);
  return { month, day };
}

function YearlyDate({ value, today, onSave }: StepProps) {
  const [draft, setDraft] = useState(() => startOfYearly(value, today));
  const count = daysInMonth(LEAP_YEAR, draft.month);
  const day = Math.min(draft.day, count);
  const monthName = dateNames.months[draft.month - 1]!;
  return (
    <>
      <PanelTitle title={t('billForm.dateTitle')} text={t('billForm.dateYearlyText')} />
      <View style={styles.grid}>
        {rowsOf(numbers(12), MONTH_COLUMNS).map((row) => (
          <View key={row[0]} style={styles.row}>
            {row.map((month) => (
              <DayCell
                key={month}
                text={dateNames.shortMonths[month - 1]!}
                label={dateNames.months[month - 1]!}
                isSelected={month === draft.month}
                onPress={() => setDraft({ month, day })}
              />
            ))}
          </View>
        ))}
      </View>
      <Days count={count} selected={day} onSelect={(next) => setDraft({ ...draft, day: next })} />
      <AppText variant="detailCaption" color="muted" style={styles.note}>
        {t('billForm.dateYearlyNote')}
      </AppText>
      <Use
        label={t('recordEntry.dateUse', { date: `${day} ${monthName}` })}
        onPress={() => onSave({ kind: 'yearly', month: draft.month, day })}
      />
    </>
  );
}

function OnceDate({ value, today, onSave }: StepProps) {
  const [date, setDate] = useState(value.kind === 'once' ? value.date : today);
  const [month, setMonth] = useState(() => monthOf(date));
  const first = dayInMonth(month, 1);
  const { year, month: number, weekday } = partsOf(first);
  const cells: (number | undefined)[] = [
    ...Array.from({ length: weekday - 1 }, () => undefined),
    ...numbers(daysInMonth(year, number)),
  ];
  return (
    <>
      <PanelTitle title={t('billForm.dateTitle')} text={t('billForm.dateOnceText')} />
      <View style={styles.month}>
        <IconButton
          icon="back"
          label={t('recordEntry.datePreviousMonth')}
          onPress={() => setMonth(addMonths(month, -1))}
        />
        <AppText variant="titleItem" accessibilityLiveRegion="polite" style={styles.monthName}>
          {formatDate(partsOf(first), 'monthYear')}
        </AppText>
        <IconButton
          icon="forward"
          label={t('recordEntry.dateNextMonth')}
          onPress={() => setMonth(addMonths(month, 1))}
        />
      </View>
      <View style={styles.grid}>
        <View aria-hidden style={styles.row}>
          {dateNames.shortWeekdays.map((name) => (
            <AppText
              key={name}
              variant="detailCaption"
              color="muted"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={styles.weekday}
            >
              {name}
            </AppText>
          ))}
        </View>
        {rowsOf(cells, DAYS_IN_WEEK).map((week, index) => (
          <View key={index} style={styles.row}>
            {Array.from({ length: DAYS_IN_WEEK }, (_, position) => {
              const day = week[position];
              if (day === undefined) return <View key={position} style={styles.empty} />;
              const shown = localDate(year, number, day);
              return (
                <DayCell
                  key={position}
                  text={String(day)}
                  label={formatDate(partsOf(shown), 'weekdayYear')}
                  isSelected={shown === date}
                  onPress={() => setDate(shown)}
                />
              );
            })}
          </View>
        ))}
      </View>
      <Use
        label={t('recordEntry.dateUse', { date: formatDate(partsOf(date), 'dayLongMonth') })}
        onPress={() => onSave({ kind: 'once', date })}
      />
    </>
  );
}

interface DaysProps {
  count: number;
  selected: number;
  onSelect: (day: number) => void;
}

function Days({ count, selected, onSelect }: DaysProps) {
  return (
    <View style={styles.grid}>
      {rowsOf(numbers(count), DAYS_IN_WEEK).map((week) => (
        <View key={week[0]} style={styles.row}>
          {Array.from({ length: DAYS_IN_WEEK }, (_, position) => {
            const day = week[position];
            if (day === undefined) return <View key={position} style={styles.empty} />;
            return (
              <DayCell
                key={position}
                text={String(day)}
                label={t('billForm.dateDay', { day })}
                isSelected={day === selected}
                onPress={() => onSelect(day)}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

function Use({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <View style={styles.use}>
      <Button label={label} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { paddingHorizontal: gap.stack, gap: gap.inline / 2 },
  row: { flexDirection: 'row' },
  empty: { flex: 1 },
  note: { textAlign: 'center', paddingHorizontal: margin.button },
  month: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: gap.stack },
  monthName: { flex: 1, minHeight: touchTarget, textAlign: 'center' },
  weekday: { flex: 1, textAlign: 'center' },
  use: { paddingHorizontal: margin.button },
});
