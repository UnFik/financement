import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AmountSheet } from '@/components/AmountSheet';
import { AppText } from '@/components/AppText';
import { warnedParams } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import { ListRow } from '@/components/ListRow';
import { SaveFailed } from '@/components/SaveFailed';
import { SelectField } from '@/components/SelectField';
import { Sheet } from '@/components/Sheet';
import { formatMoney, zeroMoney, type Money } from '@/domain/money';
import type { BillRow } from '@/features/bills/billViews';
import { useData } from '@/hooks/DataProvider';
import { useBills, usePayBillDue } from '@/hooks/queries/useBills';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { amountHint, periodText } from './paymentViews';
import { usePaymentWallets } from './usePaymentWallets';
import { SourceField, TargetField, WalletPanels, type WalletPanel } from './WalletFields';

export function PaySheet({ bill, due, onClose }: BillRow & { readonly onClose: () => void }) {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const today = useToday();
  const history = useBills().data?.history;
  const { newId } = useData();
  const [recordId] = useState(() => newId());
  const [typed, setTyped] = useState<Money>();
  const [isTried, setTried] = useState(false);
  const [panel, setPanel] = useState<WalletPanel | 'amount' | null>(null);
  const wallets = usePaymentWallets(due);
  const { isCard, isCardMissing, source, card } = wallets;
  const payment = usePayBillDue(({ warnings }) => {
    router.setParams({ ...warnedParams(warnings), ...(id ? { key: due.key } : {}) });
    onClose();
  });

  const isAmountOpen = due.isChanging && due.counted.length === 0;
  const amount = typed ?? due.left ?? zeroMoney;
  const isMissing = amount.amount === 0;

  const save = () => {
    setTried(true);
    if (isMissing || !source || (isCard && !card)) return;
    payment.send({
      billId: bill.id,
      key: due.key,
      recordId,
      walletId: source.id,
      cardWalletId: card?.id ?? null,
      amount,
      total: null,
    });
  };

  const message = () => {
    if (isCardMissing) return t('billPayment.needCard');
    if (isCard) return t('billPayment.cardNote');
    if (isAmountOpen) return t(due.amount ? 'billPayment.askAmount' : 'billPayment.noAmount');
    return history ? periodText(due, amount, history) : '';
  };

  return (
    <>
      <Sheet
        isOpen={isFocused && panel === null && !payment.error}
        onRequestClose={onClose}
        outside={{ label: t('common.close'), onPress: onClose }}
      >
        <View style={styles.texts}>
          <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
            {t('billPayment.title', { name: due.name })}
          </AppText>
          <AppText variant="detailMuted" color="muted" style={styles.center}>
            {message()}
          </AppText>
        </View>
        {isAmountOpen ? (
          <SelectField
            label={t('billPayment.amount')}
            icon="cash"
            value={isMissing ? undefined : formatMoney(amount)}
            placeholder={t('billPayment.amountEmpty')}
            error={isTried && isMissing ? t('billPayment.missingAmount') : undefined}
            onPress={() => setPanel('amount')}
          />
        ) : (
          isCard && <ListRow title={t('billPayment.amount')} detail={formatMoney(amount)} />
        )}
        {!isCardMissing && (
          <SourceField wallets={wallets} label={t('billPayment.from')} onOpen={setPanel} />
        )}
        <TargetField due={due} wallets={wallets} onOpen={setPanel} />
        <View style={styles.buttons}>
          {isCardMissing ? (
            <Button label={t('billPayment.addCard')} onPress={wallets.addCard} />
          ) : (
            <Button label={t('bills.recordPayment')} isBusy={payment.isPending} onPress={save} />
          )}
          <Button label={t('common.cancel')} variant="text" onPress={onClose} />
        </View>
      </Sheet>
      <AmountSheet
        isOpen={panel === 'amount'}
        title={t('billPayment.amount')}
        value={amount}
        textsFor={() => [amountHint(bill, due, today)]}
        onClose={() => setPanel(null)}
        onSave={(value) => {
          setTyped(value);
          setPanel(null);
        }}
      />
      <WalletPanels wallets={wallets} panel={panel} onClose={() => setPanel(null)} />
      <SaveFailed error={payment.error} onRetry={save} onClose={payment.reset} />
    </>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: margin.button },
  center: { textAlign: 'center' },
  buttons: { gap: gap.inline, paddingHorizontal: margin.button },
});
