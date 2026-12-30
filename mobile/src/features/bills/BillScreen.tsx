import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivatedWallets } from '@/components/ActivatedWallets';
import { AppText } from '@/components/AppText';
import { BudgetWarnings } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import { InfoCard } from '@/components/InfoCard';
import { ListRow } from '@/components/ListRow';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import type { Category } from '@/data/types';
import type { BillData } from '@/domain/bills/billDues';
import type { MonthKey } from '@/domain/bills/billValues';
import type { DueState } from '@/domain/bills/dueStates';
import { termAt } from '@/domain/bills/schedule';
import type { LocalDate } from '@/domain/localDate';
import { formatMoney } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useBills } from '@/hooks/queries/useBills';
import { useCategories } from '@/hooks/queries/useCategories';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, useTheme } from '@/theme';
import { BillCard, type CardLine } from './BillCard';
import { BillHistory } from './BillHistory';
import { amountKindText, dayText, fullDayText, scheduleText, statusText } from './billTexts';
import { billName, dueAfterMovedDate, historyOf, shownDue } from './billViews';
import { InstallmentCard } from './InstallmentCard';
import { countsText, installmentOf, titleText } from './installmentViews';
import { RestoredNotice } from './change/RestoredNotice';
import { SkipButton } from './change/SkipButton';
import { PayButtons } from './pay/PayButtons';
import { usePaymentChoice } from './usePaymentChoice';

function linesOf(bill: BillData, due: DueState, today: LocalDate): readonly CardLine[] {
  const date = { label: t('bills.detailDate'), value: fullDayText(due.date) };
  if (due.isPartlyPaid) {
    return [
      date,
      { label: t('bills.paid'), value: formatMoney(due.paidAmount) },
      { label: t('bills.detailAmount'), value: due.amount ? formatMoney(due.amount) : '' },
    ];
  }
  const isStopped = bill.values.stopped_from !== null;
  return [
    date,
    {
      label: t('bills.detailSchedule'),
      value: isStopped ? t('bills.stopped') : scheduleText(bill, due),
    },
    { label: t('bills.detailAmount'), value: amountKindText(due, today) },
  ];
}

function stoppedLines(bill: BillData, categories: readonly Category[]): readonly CardLine[] {
  const lines = [
    { label: t('bills.detailDate'), value: t('bills.noMoreDates') },
    { label: t('bills.detailSchedule'), value: t('bills.stopped') },
  ];
  const categoryId = bill.values.terms.at(-1)!.category_id;
  const category = categories.find(({ id }) => id === categoryId);
  if (!category) return lines;
  const value = t('bills.keptBudget', { name: nameOfCategory(category) });
  return [...lines, { label: t('bills.detailBudget'), value }];
}

function Note({ text }: { readonly text: string }) {
  return (
    <AppText variant="detailMuted" color="muted" style={styles.note}>
      {text}
    </AppText>
  );
}

export function BillScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const today = useToday();
  const { id, key } = useLocalSearchParams<{ id: string; key?: MonthKey }>();
  const bills = useBills();
  const categories = useCategories();
  const paymentChoice = usePaymentChoice(id);
  if (bills.error) throw bills.error;
  if (categories.error) throw categories.error;

  const bill = bills.data?.bills.find((item) => item.id === id);
  const due = bill && shownDue(bill, key, today);
  const history = bill ? historyOf(bill, today) : [];
  const next = bill && due && dueAfterMovedDate(bill, due, today);
  const isStopped = bill !== undefined && bill.values.stopped_from !== null;
  const isOpen = due !== undefined && !due.isPaid;
  const isLate = isOpen && due.date < today;
  const hasEnded = isStopped && !isOpen;
  const installment = bill && due && installmentOf(bill, due, today);
  const isFinished = installment?.isFinished === true;
  const fullAmount = installment?.shown.amount;
  const name = due?.name ?? (bill && billName(bill)) ?? '';
  const amount = due && (due.isPaid ? due.paidAmount : due.left);
  const allCategories = categories.data
    ? [...categories.data.expense, ...categories.data.archived]
    : [];

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <PageHeader title={name} back={{ label: t('common.back'), onPress: () => router.back() }} />
      {bill && (
        <ScrollView style={styles.page} contentContainerStyle={styles.content}>
          {paymentChoice.isChosen && (
            <Notice
              kind="success"
              title={t('syncBills.paymentChosen')}
              text={t('syncBills.paymentChosenText')}
              takesFocus
              action={{ label: t('common.close'), onPress: paymentChoice.close }}
            />
          )}
          <ActivatedWallets />
          <BudgetWarnings />
          <RestoredNotice bill={bill} />
          {hasEnded ? (
            <BillCard
              name={name}
              status={t('bills.stoppedStatus')}
              isLate={false}
              amount={amount ? formatMoney(amount) : undefined}
              lines={[
                ...(installment
                  ? [{ label: titleText(installment), value: countsText(installment) }]
                  : []),
                ...stoppedLines(bill, allCategories),
              ]}
            />
          ) : installment ? (
            <InstallmentCard installment={installment} today={today} />
          ) : (
            due && (
              <BillCard
                name={name}
                status={statusText(due, today)}
                isLate={isLate}
                amount={amount ? formatMoney(amount) : undefined}
                lines={linesOf(bill, due, today)}
              />
            )
          )}
          {isLate && <InfoCard text={t(isStopped ? 'bills.stoppedNote' : 'bills.lateNote')} />}
          {paymentChoice.isAsked && <Notice kind="warning" text={t('syncBills.billPaidTwice')} />}
          {next && (
            <ListRow
              title={t('bills.afterThis')}
              detail={t('bills.backToDay', { day: termAt(bill.values.terms, next.key).day })}
              amount={dayText(next.date, today)}
            />
          )}
          {(isOpen || (!isStopped && !isFinished)) && (
            <View style={styles.actions}>
              {isOpen && <PayButtons bill={bill} due={due} />}
              {!isStopped && !isFinished && (
                <Button
                  label={t('bills.change')}
                  variant="second"
                  onPress={() =>
                    router.navigate({
                      pathname: '/bills/[id]/edit',
                      params: due ? { id, key: due.key } : { id },
                    })
                  }
                />
              )}
              {isOpen && <SkipButton bill={bill} due={due} />}
            </View>
          )}
          <BillHistory bill={bill} current={due} dues={history} today={today} />
          {paymentChoice.isAsked && (
            <View style={styles.actions}>
              <Button label={t('syncBills.headerPayment')} onPress={paymentChoice.choose} />
            </View>
          )}
          {isFinished && <Note text={t('bills.installmentEnded')} />}
          {!isFinished && fullAmount && (
            <Note text={t('bills.installmentFull', { amount: formatMoney(fullAmount) })} />
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: contentWidth,
    alignSelf: 'center',
    gap: gap.stack,
    paddingBottom: inset.page,
  },
  note: { paddingHorizontal: margin.button },
  actions: { gap: gap.inline, paddingHorizontal: margin.button },
});
