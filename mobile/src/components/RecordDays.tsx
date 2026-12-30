import { useRouter } from 'expo-router';
import type { ReactElement } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, type Money } from '@/domain/money';
import type { Waiting } from '@/hooks/queries/useQuestions';
import { formatDay, t } from '@/i18n';
import { contentWidth, gap, inset, margin } from '@/theme';
import { AmountText } from './AmountText';
import { AppText } from './AppText';
import { ListRow } from './ListRow';
import {
  RecordRow,
  shownRecordId,
  type RecordRowProps,
  type RowPayment,
  type RowRecord,
} from './RecordRow';

type DayRow<Row extends RowRecord> = Readonly<Pick<RecordRowProps<Row>, 'record' | 'shownAmount'>>;

interface DayRefund {
  readonly id: string;
  readonly expenseId: string;
  readonly name: string;
  readonly createdAt: number;
  readonly wallet: { readonly name: string };
  readonly shownAmount: Money;
}

export interface RecordDaysDay<Row extends RowRecord> {
  readonly date: LocalDate;
  readonly total: Money | null;
  readonly records: readonly DayRow<Row>[];
  readonly refunds?: readonly DayRefund[];
}

interface RecordDaysProps<Row extends RowRecord> {
  days: readonly RecordDaysDay<Row>[];
  today: LocalDate;
  header?: ReactElement;
  footer?: ReactElement;
  empty?: ReactElement;
  detailOf?: (record: Row) => string;
  payments?: ReadonlyMap<string, RowPayment>;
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
  payments,
  waiting,
  onOpen,
}: RecordDaysProps<Row>) {
  return (
    <SectionList
      sections={days.map(({ date, total, records, refunds }) => ({
        date,
        total,
        data: rowsOf(records, refunds),
      }))}
      keyExtractor={(item) => ('refund' in item ? item.refund.id : item.record.id)}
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
      renderItem={({ item }) => {
        if ('refund' in item) return <RefundRow refund={item.refund} />;
        const { record, shownAmount } = item;
        const isWaiting = waiting?.has(shownRecordId(record)) ?? false;
        return (
          <RecordRow
            record={record}
            shownAmount={shownAmount}
            detail={detailOf?.(record)}
            payment={payments?.get(shownRecordId(record))}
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

export function rowsOf<Row extends RowRecord>(
  records: readonly DayRow<Row>[],
  refunds: readonly DayRefund[] = [],
): (DayRow<Row> | { readonly refund: DayRefund })[] {
  const createdAt = (row: DayRow<Row> | { readonly refund: DayRefund }) =>
    ('refund' in row ? row.refund.createdAt : row.record.createdAt) ?? 0;
  const rows = [...records, ...refunds.map((refund) => ({ refund }))];
  return refunds.length > 0 ? rows.sort((a, b) => createdAt(b) - createdAt(a)) : rows;
}

export function RefundRow({ refund }: { refund: DayRefund }) {
  const router = useRouter();
  return (
    <ListRow
      icon="back"
      tone="mint"
      title={refund.name}
      detail={t('recordHistory.refundDetail', { wallet: refund.wallet.name })}
      amount={formatMoney(refund.shownAmount, 'always')}
      onPress={() =>
        router.navigate({
          pathname: '/records/[id]/refunds/[refundId]',
          params: { id: refund.expenseId, refundId: refund.id },
        })
      }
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
        <AmountText variant="detailMuted" color="muted">
          {amount}
        </AmountText>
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
});
