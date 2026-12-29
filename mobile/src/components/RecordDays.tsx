import type { ReactElement } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, type Money } from '@/domain/money';
import type { Waiting } from '@/hooks/queries/useQuestions';
import { formatDay, t } from '@/i18n';
import { contentWidth, gap, inset, margin } from '@/theme';
import { AppText } from './AppText';
import { RecordRow, shownRecordId, type RecordRowProps, type RowRecord } from './RecordRow';

type DayRow<Row extends RowRecord> = Readonly<Pick<RecordRowProps<Row>, 'record' | 'shownAmount'>>;

export interface RecordDaysDay<Row extends RowRecord> {
  readonly date: LocalDate;
  readonly total: Money | null;
  readonly records: readonly DayRow<Row>[];
}

interface RecordDaysProps<Row extends RowRecord> {
  days: readonly RecordDaysDay<Row>[];
  today: LocalDate;
  header?: ReactElement;
  footer?: ReactElement;
  empty?: ReactElement;
  detailOf?: (record: Row) => string;
  waiting?: Waiting;
  onOpen: (id: string) => void;
}

export function RecordDays<Row extends RowRecord>({
  days,
  today,
  header,
  footer,
  empty,
  detailOf,
  waiting,
  onOpen,
}: RecordDaysProps<Row>) {
  return (
    <SectionList
      sections={days.map(({ date, total, records }) => ({ date, total, data: records }))}
      keyExtractor={({ record }) => record.id}
      renderSectionHeader={({ section: { date, total } }) => (
        <DayHeading
          title={
            date === today
              ? t('recordHistory.today')
              : formatDay(partsOf(date), partsOf(today), 'shortWeekday')
          }
          total={total}
        />
      )}
      renderItem={({ item: { record, shownAmount } }) => {
        const isWaiting = waiting?.has(shownRecordId(record)) ?? false;
        return (
          <RecordRow
            record={record}
            shownAmount={shownAmount}
            detail={detailOf?.(record)}
            isWaiting={isWaiting}
            onOpen={isWaiting && waiting ? waiting.open : onOpen}
          />
        );
      }}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={empty}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.content}
    />
  );
}

export function DayHeading({ title, total }: { title: string; total: Money | null }) {
  const amount = total && formatMoney(total);
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={[title, amount].filter(Boolean).join(', ')}
      style={styles.day}
    >
      <AppText variant="bodyLabel" style={styles.title}>
        {title}
      </AppText>
      {amount && (
        <AppText variant="detailMuted" color="muted" style={styles.amount}>
          {amount}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    paddingBottom: inset.page,
  },
  day: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: gap.stack,
    paddingHorizontal: margin.row,
    paddingTop: inset.row,
    paddingBottom: gap.inline / 2,
  },
  title: { flexGrow: 1, maxWidth: '100%' },
  amount: { maxWidth: '100%' },
});
