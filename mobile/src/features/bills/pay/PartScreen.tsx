import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountSheet } from '@/components/AmountSheet';
import { AppText } from '@/components/AppText';
import { warnedParams } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import { PageHeader } from '@/components/PageHeader';
import { SaveFailed } from '@/components/SaveFailed';
import { SelectField } from '@/components/SelectField';
import type { MonthKey } from '@/domain/bills/billValues';
import { formatMoney, money, zeroMoney, type Money } from '@/domain/money';
import { PaymentOverLeftError } from '@/domain/records/paymentErrors';
import { shownDue, type BillRow } from '@/features/bills/billViews';
import { useData } from '@/hooks/DataProvider';
import { useBills, usePayBillDue } from '@/hooks/queries/useBills';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { contentWidth, gap, inset, margin, radius, useTheme } from '@/theme';
import { amountHint, installmentNumber } from './paymentViews';
import { usePaymentWallets } from './usePaymentWallets';
import { SourceField, TargetField, WalletPanels, type WalletPanel } from './WalletFields';

export function PartScreen() {
  const { colors } = useTheme();
  const today = useToday();
  const { id, key } = useLocalSearchParams<{ id: string; key: MonthKey }>();
  const bills = useBills();
  if (bills.error) throw bills.error;
  const bill = bills.data?.bills.find((item) => item.id === id);
  const due = bill && shownDue(bill, key, today);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      {bill && due && !due.isPaid && <PartForm bill={bill} due={due} />}
    </SafeAreaView>
  );
}

function PartForm({ bill, due }: BillRow) {
  const { colors } = useTheme();
  const router = useRouter();
  const isFocused = useIsFocused();
  const today = useToday();
  const { newId } = useData();
  const [recordId] = useState(() => newId());
  const [typedPart, setPart] = useState<Money>();
  const [typedTotal, setTotal] = useState<Money>();
  const [isTried, setTried] = useState(false);
  const [panel, setPanel] = useState<WalletPanel | 'part' | 'total' | null>(null);
  const wallets = usePaymentWallets(due);
  const { isCard, source, card } = wallets;
  const payment = usePayBillDue(({ warnings }) =>
    router.dismissTo({
      pathname: '/bills/[id]',
      params: { id: bill.id, key: due.key, ...warnedParams(warnings) },
    }),
  );

  const number = installmentNumber(bill, due);
  const isRest = due.isPartlyPaid;
  const isAmountOpen = due.isChanging && due.counted.length === 0;
  const total = typedTotal ?? due.amount ?? zeroMoney;
  const left = isAmountOpen ? total : (due.left ?? zeroMoney);
  const part = typedPart ?? (isRest ? left : zeroMoney);
  const paid = due.paidAmount.amount;
  const overLeft =
    payment.error instanceof PaymentOverLeftError
      ? payment.error.left
      : left.amount > 0 && part.amount > left.amount
        ? left
        : null;
  const isOver = overLeft !== null;
  const counted = isOver ? 0 : part.amount;
  const isFull = left.amount > 0 && part.amount >= left.amount;
  const partError = overLeft
    ? t('billPayment.overLeft', { amount: formatMoney(overLeft) })
    : isTried && part.amount === 0
      ? t('billPayment.missingAmount')
      : undefined;
  const isTotalMissing = isAmountOpen && total.amount === 0;
  const fullLabel =
    number === null ? t('bills.recordPayment') : t('billPayment.payOff', { number });

  const save = () => {
    setTried(true);
    if (part.amount === 0 || isTotalMissing || part.amount > left.amount) return;
    if (!source || (isCard && !card)) return;
    payment.send({
      billId: bill.id,
      key: due.key,
      recordId,
      walletId: source.id,
      cardWalletId: card?.id ?? null,
      amount: part,
      total: isAmountOpen ? total : null,
    });
  };

  const rows: readonly (readonly [string, Money])[] = isRest
    ? [
        [t('billPayment.alreadyPaid'), due.paidAmount],
        [t('billPayment.leftAfter'), money(Math.max(left.amount - counted, 0))],
      ]
    : [
        [t('billPayment.paidPart'), money(paid + counted)],
        [t('billPayment.leftUnpaid'), money(Math.max(left.amount - counted, 0))],
      ];
  const name = number === null ? due.name : t('bills.installmentName', { number });

  return (
    <>
      <PageHeader
        title={t(isRest && number !== null ? 'billPayment.restTitle' : 'billPayment.part')}
        back={{ label: t('common.back'), onPress: () => router.back() }}
      />
      <ScrollView style={styles.page} contentContainerStyle={styles.content}>
        {isAmountOpen && (
          <SelectField
            label={t('billPayment.amount')}
            icon="cash"
            value={isTotalMissing ? undefined : formatMoney(total)}
            placeholder={t('billPayment.amountEmpty')}
            error={isTried && isTotalMissing ? t('billPayment.noAmount') : undefined}
            onPress={() => setPanel('total')}
          />
        )}
        <SelectField
          label={t('billPayment.paidPart')}
          icon="cash"
          value={part.amount === 0 ? undefined : formatMoney(part)}
          placeholder={t('billPayment.amountEmpty')}
          error={partError}
          onPress={() => setPanel('part')}
        />
        <SourceField
          wallets={wallets}
          label={t(number === null ? 'billPayment.from' : 'billPayment.wallet')}
          onOpen={setPanel}
        />
        <TargetField due={due} wallets={wallets} onOpen={setPanel} />
        <View style={[styles.summary, { backgroundColor: colors.surface }]}>
          {[[name, isAmountOpen ? total : (due.amount ?? zeroMoney)] as const, ...rows].map(
            ([label, value]) => (
              <View
                key={label}
                accessible
                accessibilityLabel={`${label}, ${formatMoney(value)}`}
                style={styles.line}
              >
                <AppText variant="detailMuted" color="muted">
                  {label}
                </AppText>
                <AppText variant="detailValue">{formatMoney(value)}</AppText>
              </View>
            ),
          )}
        </View>
        <View style={styles.actions}>
          <Button
            label={isFull || isOver ? fullLabel : t('billPayment.recordPart')}
            isBusy={payment.isPending}
            onPress={save}
          />
        </View>
      </ScrollView>
      <AmountSheet
        isOpen={isFocused && panel === 'part'}
        title={t('billPayment.paidPart')}
        value={part}
        textsFor={() => []}
        onClose={() => setPanel(null)}
        onSave={(value) => {
          payment.reset();
          setPart(value);
          setPanel(null);
        }}
      />
      <AmountSheet
        isOpen={isFocused && panel === 'total'}
        title={t('billPayment.amount')}
        value={total}
        textsFor={() => [amountHint(bill, due, today)]}
        onClose={() => setPanel(null)}
        onSave={(value) => {
          setTotal(value);
          setPanel(null);
        }}
      />
      <WalletPanels wallets={wallets} panel={panel} onClose={() => setPanel(null)} />
      <SaveFailed
        error={payment.error instanceof PaymentOverLeftError ? null : payment.error}
        onRetry={save}
        onClose={payment.reset}
      />
    </>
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
  summary: {
    gap: gap.stack,
    borderRadius: radius.card,
    marginHorizontal: margin.card,
    padding: inset.row,
  },
  line: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: gap.inline,
  },
  actions: { paddingHorizontal: margin.button },
});
