import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivatedWallets, activatedParams } from '@/components/ActivatedWallets';
import { BudgetWarnings, warnedParams } from '@/components/BudgetWarnings';
import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { SaveFailed } from '@/components/SaveFailed';
import type { DeletedRefund } from '@/data/records/refunds';
import type { WriteEffects } from '@/data/types';
import { partsOf } from '@/domain/localDate';
import { formatMoney } from '@/domain/money';
import { DuePaidError } from '@/domain/records/paymentErrors';
import { RefundError } from '@/domain/refunds/refundErrors';
import { useDeletedRecords, useRestoreRecord } from '@/hooks/queries/useRecords';
import { useDeletedRefunds, useRestoreRefund } from '@/hooks/queries/useRefunds';
import { useToday } from '@/hooks/useToday';
import { formatDay, t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { recordTrashRow, TrashRow } from './TrashRow';

export function TrashScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const records = useDeletedRecords();
  const refunds = useDeletedRefunds();
  const record = useRestoreRecord();
  const refund = useRestoreRefund();
  const today = useToday();
  const error = records.error ?? refunds.error;
  if (error) throw error;

  const onSuccess = ({ activated, warnings }: WriteEffects) =>
    router.dismissTo({
      pathname: '/records',
      params: { ...activatedParams(activated), ...warnedParams(warnings) },
    });
  const restoreRecord = (id: string) => {
    refund.reset();
    record.mutate(id, { onSuccess });
  };
  const restoreRefund = (id: string) => {
    record.reset();
    refund.mutate(id, { onSuccess });
  };
  const isPending = record.isPending || refund.isPending;
  const paidAgain = record.error instanceof DuePaidError ? record.error : undefined;
  const refusal =
    refund.error instanceof RefundError
      ? refusalOf(
          refund.error,
          refunds.data?.find(({ id }) => id === refund.variables),
        )
      : paidAgain &&
        t('trash.paidRefused', {
          name: paidAgain.dueName,
          date: formatDay(partsOf(paidAgain.dueDate), partsOf(today), 'dayMonth'),
        });

  const rows =
    records.data && refunds.data
      ? [
          ...refunds.data.map((deleted) => ({
            key: deleted.id,
            deletedDate: deleted.deletedDate,
            icon: 'back' as const,
            tone: 'mint' as const,
            name: deleted.name,
            detail: t('trash.refund', { amount: formatMoney(deleted.amount, 'always') }),
            days: deleted.daysLeft,
            onRestore: () => restoreRefund(deleted.id),
          })),
          ...records.data.map((deleted) => ({
            key: deleted.record.id,
            deletedDate: deleted.deletedDate,
            ...recordTrashRow(deleted, today),
            onRestore: () => restoreRecord(deleted.record.id),
          })),
        ].sort((a, b) => b.deletedDate.localeCompare(a.deletedDate))
      : undefined;

  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('trash.title')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      {rows && (
        <FlatList
          data={rows}
          keyExtractor={({ key }) => key}
          renderItem={({ item: { key, deletedDate, ...row } }) => (
            <TrashRow {...row} isDisabled={isPending} />
          )}
          ListHeaderComponent={
            <View style={styles.header}>
              <ActivatedWallets />
              <BudgetWarnings />
              {rows.length > 0 && (
                <AppText variant="detailMuted" color="muted" style={styles.text}>
                  {t('trash.text')}
                </AppText>
              )}
              {refusal && <Notice kind="warning" text={refusal} />}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              picture="trash"
              title={t('trash.emptyTitle')}
              text={t('trash.emptyText')}
              action={{
                label: t('recordHistory.openList'),
                onPress: () => router.dismissTo('/records'),
              }}
            />
          }
          contentContainerStyle={styles.content}
        />
      )}
      <SaveFailed
        error={paidAgain ? null : record.error}
        onRetry={() => record.variables && restoreRecord(record.variables)}
        onClose={record.reset}
      />
      <SaveFailed
        error={refund.error instanceof RefundError ? null : refund.error}
        onRetry={() => refund.variables && restoreRefund(refund.variables)}
        onClose={refund.reset}
      />
    </SafeAreaView>
  );
}

function refusalOf({ problems }: RefundError, deleted?: DeletedRefund) {
  const name = deleted?.name ?? '';
  const [first] = problems;
  if (first?.problem === 'more_than_left') {
    return t('trash.refundRefusedLeft', { name, amount: formatMoney(first.maximum) });
  }
  if (first?.field === 'category') return t('trash.refundRefusedPart', { name });
  return t('trash.refundRefusedDate', { name });
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    paddingBottom: inset.page,
  },
  header: { gap: gap.stack, paddingTop: gap.stack },
  text: { paddingHorizontal: margin.button },
});
