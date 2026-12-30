import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { activatedParams } from '@/components/ActivatedWallets';
import { warnedParams } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import { ChoiceSheet } from '@/components/ChoiceSheet';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { ListRow } from '@/components/ListRow';
import { SaveFailed } from '@/components/SaveFailed';
import type { BillPayment } from '@/domain/bills/billDues';
import { formatMoney, money } from '@/domain/money';
import type { BillRow } from '@/features/bills/billViews';
import { dayText } from '@/features/bills/billTexts';
import { longDayText } from '@/features/bills/change/longDayText';
import { useTakeBillPaymentBack } from '@/hooks/queries/useBills';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';

interface PaidRowProps extends BillRow {
  readonly title: string;
  readonly detail: string;
  readonly amount: string;
}

export function PaidRow({ due, title, detail, amount }: PaidRowProps) {
  const router = useRouter();
  const today = useToday();
  const [isChoosing, setChoosing] = useState(false);
  const [selected, setSelected] = useState<BillPayment>();
  const takeBack = useTakeBillPaymentBack(({ activated, warnings }) => {
    setSelected(undefined);
    router.setParams({
      ...activatedParams(activated),
      ...warnedParams(warnings),
      key: due.key,
    });
  });
  const start = () => {
    if (due.counted.length === 1) setSelected(due.counted[0]);
    else setChoosing(true);
  };
  const confirm = () => {
    if (selected) takeBack.send(selected.values.record_id);
  };
  const amountOf = (payment: BillPayment) => formatMoney(money(payment.amount));
  const effect = due.categoryId === null ? 'takeBackTransfer' : 'takeBackExpense';

  return (
    <View>
      <ListRow title={title} detail={detail} amount={amount} icon="check" />
      <View style={styles.action}>
        <Button
          label={t('billPayment.takeBack')}
          accessibilityLabel={t('billPayment.takeBackLabel', {
            name: due.name,
            date: longDayText(due.date),
          })}
          variant="text"
          isCompact
          onPress={start}
        />
      </View>
      <ChoiceSheet
        isOpen={isChoosing}
        title={t('billPayment.takeBack')}
        text={t('billPayment.pickPayment')}
        closeLabel={t('common.close')}
        choices={due.counted.map((payment) => ({
          value: payment.id,
          title: dayText(payment.paidOn, today),
          detailAmount: amountOf(payment),
        }))}
        onSelect={(id) => {
          setChoosing(false);
          setSelected(due.counted.find((payment) => payment.id === id));
        }}
        onClose={() => setChoosing(false)}
      />
      <ConfirmSheet
        isOpen={selected !== undefined && !takeBack.error}
        icon="trash"
        question={t('billPayment.takeBackQuestion')}
        effect={
          selected ? t(`billPayment.${effect}`, { name: due.name, amount: amountOf(selected) }) : ''
        }
        confirmLabel={t('billPayment.takeBack')}
        cancelLabel={t('common.back')}
        isDanger
        isBusy={takeBack.isPending}
        onConfirm={confirm}
        onCancel={() => setSelected(undefined)}
      />
      <SaveFailed error={takeBack.error} onRetry={confirm} onClose={takeBack.reset} />
    </View>
  );
}

const styles = StyleSheet.create({
  action: { alignItems: 'flex-end', gap: gap.inline, paddingHorizontal: margin.row },
});
