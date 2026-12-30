import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { warnedParams } from '@/components/BudgetWarnings';
import { activatedParams } from '@/components/ActivatedWallets';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { categoryChoice } from '@/components/CategoryPanel';
import { ChoiceList } from '@/components/ChoiceSheet';
import { DatePicker } from '@/components/DatePicker';
import { LeaveQuestion } from '@/components/LeaveQuestion';
import { Notice } from '@/components/Notice';
import { PageHeader } from '@/components/PageHeader';
import { SaveFailed } from '@/components/SaveFailed';
import { SelectField } from '@/components/SelectField';
import { WalletAmount } from '@/components/WalletAmount';
import type { ExpenseRefund, ExpenseRefunds } from '@/data/records/refunds';
import type { ExpenseRecord, SplitRecord } from '@/data/types';
import { partsOf } from '@/domain/localDate';
import {
  addMoney,
  compareMoney,
  formatMoney,
  subtractMoney,
  zeroMoney,
  type Money,
} from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import { useRecord } from '@/hooks/queries/useRecords';
import { useChangeRefund, useExpenseRefunds, useSaveRefund } from '@/hooks/queries/useRefunds';
import { useData } from '@/hooks/DataProvider';
import { useLeaveQuestion } from '@/hooks/useLeaveQuestion';
import { useToday } from '@/hooks/useToday';
import { formatDate, formatDay, t } from '@/i18n';
import { contentWidth, gap, inset, margin, radius, useTheme } from '@/theme';
import { RecordMissing } from './RecordMissing';

type Expense = ExpenseRecord | SplitRecord;

export function RefundFormScreen() {
  const { id, refundId } = useLocalSearchParams<{ id: string; refundId?: string }>();
  const record = useRecord(id);
  const refunds = useExpenseRefunds(id);
  const router = useRouter();
  const [isOpened, setIsOpened] = useState(false);
  if (refunds.data?.canRefund && !isOpened) setIsOpened(true);
  const error = record.error ?? refunds.error;
  if (error) throw error;
  if (record.data === undefined || refunds.data === undefined) return null;

  const expense = record.data;
  const refund = refunds.data?.refunds.find((one) => one.id === refundId);
  const isMissing = refundId ? !refund : !isOpened && !refunds.data?.canRefund;
  if ((expense?.kind !== 'expense' && expense?.kind !== 'split') || !refunds.data || isMissing) {
    return (
      <Page onBack={() => router.back()}>
        {refunds.data && refunds.data.refunds.length > 0 && !refunds.data.canRefund ? (
          <Notice icon="info" text={t('recordHistory.refundAllBack')} />
        ) : (
          <RecordMissing />
        )}
      </Page>
    );
  }
  return <RefundForm expense={expense} refunds={refunds.data} refund={refund} />;
}

interface PageProps {
  isChange?: boolean;
  onBack: () => void;
  children: ReactNode;
}

function Page({ isChange = false, onBack, children }: PageProps) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: colors.canvas }]}>
      <PageHeader
        title={t(isChange ? 'recordHistory.refundChange' : 'recordHistory.refundTitle')}
        back={{ label: t('common.back'), onPress: onBack }}
      />
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

interface RefundFormProps {
  expense: Expense;
  refunds: ExpenseRefunds;
  refund?: ExpenseRefund;
}

function RefundForm({ expense, refunds, refund }: RefundFormProps) {
  const router = useRouter();
  const today = useToday();
  const { newId } = useData();
  const [newRefundId] = useState(() => newId());
  const [amount, setAmount] = useState<Money>(refund?.amount ?? zeroMoney);
  const [date, setDate] = useState(refund?.date ?? today);
  const [isEntered, setIsEntered] = useState(false);
  const [isPicking, setIsPicking] = useState(false);
  const isSplit = expense.kind === 'split';
  const [chosen, setChosen] = useState<string | null>(refund?.category.id ?? null);
  const [isPartStep, setIsPartStep] = useState(isSplit && !refund);
  const saving = useSaveRefund();
  const changing = useChangeRefund();
  const stepBack = isSplit && !refund && !isPartStep ? () => setIsPartStep(true) : null;
  const leaving = useLeaveQuestion(
    amount.amount !== (refund?.amount.amount ?? 0) || date !== (refund?.date ?? today),
    stepBack,
  );

  const categoryId = expense.kind === 'split' ? chosen : expense.category.id;
  const left = refunds.left.find(({ category }) => category.id === categoryId);

  if (isPartStep || !left) {
    return (
      <Page onBack={() => router.back()}>
        <ChoiceList
          title={t('recordHistory.refundPartQuestion')}
          text={t('recordHistory.refundPartQuestionText')}
          choices={refunds.left.map(({ category, amount: remaining }) => {
            const choice = categoryChoice(
              { ...category, name: nameOfCategory(category) },
              `${t('recordHistory.refundLeft')} ${formatMoney(remaining)}`,
            );
            return remaining.amount > 0
              ? choice
              : { ...choice, disabledReason: t('recordHistory.refundAllBack') };
          })}
          selected={chosen ?? undefined}
          onSelect={setChosen}
        />
        <View style={styles.footer}>
          <Button
            label={t('recordHistory.refundNext')}
            isDisabled={!left}
            onPress={() => setIsPartStep(false)}
          />
        </View>
        <LeaveQuestion question={leaving} />
      </Page>
    );
  }

  const remaining = refund ? addMoney(left.amount, refund.amount) : left.amount;
  const fits = remaining.amount > 0 ? remaining : zeroMoney;
  const maximum = refund?.isCounted && compareMoney(refund.amount, fits) > 0 ? refund.amount : fits;
  const total =
    expense.kind === 'split'
      ? expense.parts.find((part) => part.category.id === categoryId)!.amount
      : expense.amount;
  const cameBack = subtractMoney(total, maximum);
  const categoryName = nameOfCategory(left.category);
  const maximumText = isSplit
    ? t('recordHistory.refundPartMaximum', { amount: formatMoney(maximum), name: categoryName })
    : cameBack.amount > 0
      ? t('recordHistory.refundReturned', {
          maximum: formatMoney(maximum),
          amount: formatMoney(cameBack),
        })
      : t('recordHistory.refundMaximumText', { amount: formatMoney(maximum) });
  const isZero = amount.amount <= 0;
  const isOver = compareMoney(amount, maximum) > 0;
  const mutation = refund ? changing : saving;
  const entryProblem = isOver
    ? maximumText
    : isZero && isEntered
      ? t('recordHistory.refundAmountZero')
      : undefined;
  const problem = mutation.isPending ? undefined : entryProblem;
  const expenseDate = formatDay(partsOf(expense.date), partsOf(today), 'dayMonth');

  const save = () => {
    if (refund) {
      changing.mutate(
        { id: refund.id, amount, date },
        {
          onSuccess: ({ activated, warnings }) => {
            leaving.allowLeave();
            router.dismissTo({
              pathname: '/records/[id]/refunds/[refundId]',
              params: {
                id: expense.id,
                refundId: refund.id,
                ...activatedParams(activated),
                ...warnedParams(warnings),
              },
            });
          },
        },
      );
    } else {
      saving.mutate(
        { id: newRefundId, expenseId: expense.id, categoryId, amount, date },
        {
          onSuccess: ({ activated, warnings }) => {
            leaving.allowLeave();
            router.dismissTo({
              pathname: '/records/[id]',
              params: {
                id: expense.id,
                refunded: newRefundId,
                revived: activated.length > 0 ? '1' : undefined,
                ...warnedParams(warnings),
              },
            });
          },
        },
      );
    }
  };

  const columns = [
    ...(isSplit ? [{ label: t('recordHistory.refundPart'), value: categoryName }] : []),
    {
      label: t(refund ? 'recordHistory.refundMaximum' : 'recordHistory.refundLeft'),
      value: formatMoney(maximum),
    },
    ...(isSplit ? [] : [{ label: t('recordHistory.refundTarget'), value: expense.wallet.name }]),
  ];

  return (
    <Page isChange={refund !== undefined} onBack={() => router.back()}>
      <WalletAmount
        label={t('recordHistory.refundAmount')}
        value={amount}
        text={maximumText}
        onChange={(next) => {
          setAmount(next);
          setIsEntered(true);
        }}
      />
      {problem && <Notice kind="error" text={problem} />}
      <SelectField
        label={t('recordHistory.refundDate')}
        icon="calendar"
        tone="orange"
        value={formatDate(partsOf(date), 'dayMonthYear')}
        placeholder={t('recordEntry.dateChange')}
        onPress={() => setIsPicking(true)}
      />
      <Columns columns={columns} />
      <Notice
        icon="info"
        text={t(isSplit ? 'recordHistory.refundInfoPart' : 'recordHistory.refundInfo', {
          name: expense.name,
          date: expenseDate,
          category: categoryName,
          wallet: expense.wallet.name,
        })}
      />
      <View style={styles.footer}>
        <Button
          label={t(refund ? 'recordHistory.saveChange' : 'recordHistory.refundSave')}
          isDisabled={isZero || isOver}
          isBusy={mutation.isPending}
          onPress={save}
        />
      </View>
      <DatePicker
        isOpen={isPicking}
        title={t('recordHistory.refundDate')}
        text={t('recordHistory.refundDateText', { date: expenseDate })}
        value={date}
        today={today}
        earliest={expense.date}
        onSelect={(next) => {
          setDate(next);
          setIsPicking(false);
        }}
        onClose={() => setIsPicking(false)}
      />
      <SaveFailed error={mutation.error} onRetry={save} onClose={mutation.reset} />
      <LeaveQuestion question={leaving} />
    </Page>
  );
}

function Columns({ columns }: { columns: readonly { label: string; value: string }[] }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.columns, { backgroundColor: colors.surface }]}>
      {columns.map(({ label, value }) => (
        <View
          key={label}
          accessible
          accessibilityLabel={`${label}, ${value}`}
          style={styles.column}
        >
          <AppText variant="detailCaption" color="muted">
            {label}
          </AppText>
          <AppText variant="bodyLabel">{value}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: contentWidth,
    gap: inset.row,
    paddingVertical: inset.row,
  },
  columns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: gap.stack,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: inset.row,
  },
  column: { flexGrow: 1, flexBasis: 120 },
  footer: { marginTop: 'auto', paddingHorizontal: margin.button },
});
