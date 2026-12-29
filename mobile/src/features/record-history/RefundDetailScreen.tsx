import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivatedWallets, activatedParams } from '@/components/ActivatedWallets';
import { BudgetWarnings, warnedParams } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { PageHeader } from '@/components/PageHeader';
import { Receipt } from '@/components/Receipt';
import { SaveFailed } from '@/components/SaveFailed';
import { partsOf } from '@/domain/localDate';
import { formatMoney, negateMoney } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useRecord } from '@/hooks/queries/useRecords';
import { useDeleteRefund, useExpenseRefunds } from '@/hooks/queries/useRefunds';
import { useToday } from '@/hooks/useToday';
import { formatDate, formatDay, t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { RecordMissing } from './RecordMissing';

export function RefundDetailScreen() {
  const { id, refundId } = useLocalSearchParams<{ id: string; refundId: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const today = useToday();
  const record = useRecord(id);
  const refunds = useExpenseRefunds(id);
  const deletion = useDeleteRefund();
  const [isAsking, setIsAsking] = useState(false);
  const error = record.error ?? refunds.error;
  if (error) throw error;
  if (record.data === undefined || refunds.data === undefined) return null;

  const expense = record.data;
  const found =
    expense?.kind === 'expense' || expense?.kind === 'split'
      ? refunds.data?.refunds.find((one) => one.id === refundId)
      : undefined;
  if (!found && deletion.isSuccess) return null;
  const refund = found && (expense?.kind === 'expense' || expense?.kind === 'split') && found;

  const remove = () =>
    deletion.mutate(refundId, {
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
        title={t('recordHistory.refundTitle')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
        action={
          refund
            ? {
                icon: 'delete',
                color: 'alert',
                label: t('recordHistory.refundDelete'),
                onPress: () => setIsAsking(true),
              }
            : undefined
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        {refund && (expense?.kind === 'expense' || expense?.kind === 'split') ? (
          <>
            <ActivatedWallets />
            <BudgetWarnings />
            <Receipt
              record={{
                id: refund.id,
                date: refund.date,
                wallet: expense.wallet,
                kind: 'expense',
                name: expense.name,
                category: refund.category,
              }}
              picture={{ icon: 'back', tone: 'mint' }}
              amount={formatMoney(refund.amount, 'always')}
              type={t('recordHistory.refundTitle')}
              values={[
                {
                  label: t('recordHistory.date'),
                  value: formatDate(partsOf(refund.date), 'weekdayYear'),
                },
                { label: t('recordHistory.refundTarget'), value: expense.wallet.name },
                { label: t('recordHistory.category'), value: nameOfCategory(refund.category) },
                {
                  label: t('recordHistory.refundExpense'),
                  value: t('recordHistory.refundExpenseValue', {
                    amount: formatMoney(negateMoney(expense.amount)),
                    date: formatDay(partsOf(expense.date), partsOf(today), 'dayMonth'),
                  }),
                },
              ]}
            />
            <View style={styles.footer}>
              <Button
                label={t('recordHistory.refundChange')}
                onPress={() =>
                  router.navigate({
                    pathname: '/records/[id]/refund',
                    params: { id, refundId },
                  })
                }
              />
              <Button
                label={t('recordHistory.refundSee')}
                variant="second"
                onPress={() => router.navigate({ pathname: '/records/[id]', params: { id } })}
              />
            </View>
          </>
        ) : (
          <RecordMissing />
        )}
      </ScrollView>
      {refund && expense && (
        <ConfirmSheet
          isOpen={isAsking}
          icon="delete"
          question={t('recordHistory.refundDeleteQuestion')}
          effect={t('recordHistory.deleteRestorable', {
            effect: t('recordHistory.refundDeleteEffect', {
              amount: formatMoney(refund.amount),
              wallet: expense.wallet.name,
              category: nameOfCategory(refund.category),
            }),
          })}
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
  footer: { marginTop: 'auto', gap: gap.inline },
});
