import { StyleSheet, View } from 'react-native';
import { SectionHeading } from '@/components/SectionHeading';
import { useRecord } from '@/hooks/queries/useRecords';
import type { BillData, BillPayment } from '@/domain/bills/billDues';
import type { DueState } from '@/domain/bills/dueStates';
import { formatMoney, money } from '@/domain/money';
import { t } from '@/i18n';
import { gap } from '@/theme';
import { dayText, lastPaidOn } from './billTexts';
import { SkippedRow } from './change/SkippedRow';
import { EmptyHistory } from './pay/EmptyHistory';
import { PaidRow } from './pay/PaidRow';
import type { LocalDate } from '@/domain/localDate';

interface EntryProps {
  readonly bill: BillData;
  readonly due: DueState;
  readonly today: LocalDate;
}

const isInstallment = ({ values }: BillData, due: DueState) =>
  values.payments !== null && due.kind === 'monthly' && due.number !== null;

function titleOf(bill: BillData, due: DueState, today: LocalDate): string {
  if (isInstallment(bill, due)) {
    const key = due.isPaid ? 'bills.installmentName' : 'bills.installmentPartName';
    return t(key, { number: due.number! });
  }
  return due.isPaid ? dayText(due.date, today) : t('bills.part');
}

function paidText(counted: readonly BillPayment[], today: LocalDate): string {
  const date = dayText(lastPaidOn(counted), today);
  if (counted.length === 1) return date;
  if (counted.length === 2) return t('bills.paidTwice', { date });
  return t('bills.paidTimes', { date, count: counted.length });
}

function PaidEntry({ bill, due, today }: EntryProps) {
  const record = useRecord(due.counted[0]!.values.record_id).data;
  const paid = paidText(due.counted, today);
  const wallet = due.counted.length === 1 && !isInstallment(bill, due) && record?.wallet.name;
  return (
    <PaidRow
      bill={bill}
      due={due}
      title={titleOf(bill, due, today)}
      detail={wallet ? `${paid} · ${wallet}` : paid}
      amount={formatMoney(money(due.paidAmount.amount))}
    />
  );
}

export function BillHistory({
  bill,
  dues,
  today,
  current,
}: {
  readonly bill: BillData;
  readonly current: DueState | undefined;
  readonly dues: readonly DueState[];
  readonly today: LocalDate;
}) {
  return (
    <View style={styles.history}>
      <SectionHeading title={t('bills.historyTitle')} />
      {dues.length === 0 && <EmptyHistory bill={bill} due={current} />}
      {dues.map((due) =>
        due.isSkipped ? (
          <SkippedRow key={due.key} bill={bill} due={due} />
        ) : (
          <PaidEntry key={due.key} bill={bill} due={due} today={today} />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  history: { gap: gap.inline },
});
