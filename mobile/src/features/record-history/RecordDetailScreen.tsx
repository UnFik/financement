import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivatedWallets, activatedParams } from '@/components/ActivatedWallets';
import { BudgetWarnings, warnedParams } from '@/components/BudgetWarnings';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { Receipt } from '@/components/Receipt';
import { SaveFailed } from '@/components/SaveFailed';
import { partsOf } from '@/domain/localDate';
import { sumMoney } from '@/domain/money';
import { useExpenseRefunds } from '@/hooks/queries/useRefunds';
import { useDeleteRecord, useRecord } from '@/hooks/queries/useRecords';
import { useToday } from '@/hooks/useToday';
import { formatDay, t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { deleteQuestion } from './deleteQuestion';
import { recordDetail } from './recordDetail';
import { RecordMissing } from './RecordMissing';
import { RefundList } from './RefundList';
import { RefundSaved } from './RefundSaved';
import { useBillPayments } from './useBillPayments';

export function RecordDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const { data: record, error } = useRecord(id);
  const refunds = useExpenseRefunds(id);
  const deletion = useDeleteRecord();
  const today = useToday();
  const payment = useBillPayments().get(id);
  const [isAsking, setIsAsking] = useState(false);

  if (error) throw error;
  if (refunds.error) throw refunds.error;
  if (record === undefined || (record === null && deletion.isSuccess)) return null;
  if (record?.kind === 'fee') {
    return <Redirect href={{ pathname: '/records/[id]', params: { id: record.transferId } }} />;
  }
  const detail = record && recordDetail(record);
  const listed = refunds.data?.refunds ?? [];
  const refunded =
    record && listed.length > 0
      ? sumMoney(
          listed.filter(({ isCounted }) => isCounted).map(({ amount }) => amount),
          record.amount.currency,
        )
      : undefined;
  const paid = payment && {
    name: payment.billName,
    date: formatDay(partsOf(payment.dueDate), partsOf(today), 'dayMonth'),
  };
  const billValues = paid
    ? [{ label: t('recordHistory.billRow'), value: t('recordHistory.billValue', paid) }]
    : [];
  const remove = () =>
    deletion.mutate(id, {
      onSuccess: ({ activated, warnings }) =>
        router.replace({
          pathname: '/trash',
          params: { ...activatedParams(activated), ...warnedParams(warnings) },
        }),
      onError: () => setIsAsking(false),
    });
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t('recordHistory.detailTitle')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
        action={
          record
            ? {
                icon: 'delete',
                color: 'alert',
                label: t('recordHistory.delete'),
                onPress: () => setIsAsking(true),
              }
            : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        {detail ? (
          <>
            <RefundSaved wallet={record.wallet.name} refunds={listed} />
            <ActivatedWallets />
            <BudgetWarnings />
            {paid && !payment.isCounted && (
              <Notice kind="warning" text={t('recordHistory.billNotCounted', paid)} />
            )}
            <Receipt
              record={record}
              amount={detail.amount}
              type={detail.type}
              values={[...detail.values, ...billValues]}
            />
            {detail.note && (
              <AppText variant="detailCaption" color="muted" style={styles.note}>
                {detail.note}
              </AppText>
            )}
            {refunds.data && refunded && (
              <RefundList data={refunds.data} total={refunded} isSplit={record.kind === 'split'} />
            )}
            <View style={styles.footer}>
              {record.kind === 'adjustment' ? (
                <Button
                  label={t('recordHistory.adjustAgain')}
                  onPress={() =>
                    router.navigate({
                      pathname: '/wallets/[id]/adjust',
                      params: { id: record.wallet.id },
                    })
                  }
                />
              ) : (
                <Button
                  label={t('recordHistory.change')}
                  onPress={() =>
                    router.navigate({ pathname: '/records/[id]/edit', params: { id } })
                  }
                />
              )}
              {refunds.data?.canRefund && (
                <Button
                  label={t('recordHistory.refundAdd')}
                  variant="second"
                  onPress={() =>
                    router.navigate({ pathname: '/records/[id]/refund', params: { id } })
                  }
                />
              )}
            </View>
          </>
        ) : (
          <RecordMissing />
        )}
      </ScrollView>
      {record && (
        <ConfirmSheet
          isOpen={isAsking}
          icon="delete"
          {...deleteQuestion(record, refunded)}
          confirmLabel={t('common.delete')}
          cancelLabel={t('common.cancel')}
          isDanger
          isBusy={deletion.isPending}
          onConfirm={remove}
          onCancel={() => setIsAsking(false)}
        />
      )}
      <SaveFailed error={deletion.error} onRetry={remove} onClose={deletion.reset} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: contentWidth,
    gap: margin.button,
    paddingHorizontal: margin.button,
    paddingVertical: inset.row,
  },
  note: { textAlign: 'center' },
  footer: { marginTop: 'auto', gap: gap.inline },
});
