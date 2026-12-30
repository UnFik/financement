import { useRouter } from 'expo-router';
import { useReducer, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { activatedParams } from '@/components/ActivatedWallets';
import { warnedParams } from '@/components/BudgetWarnings';
import { Button } from '@/components/Button';
import type { CategoryOption } from '@/components/CategoryPanel';
import { errorTextsOf } from '@/components/entryErrors';
import { EntryPanels, type EntryPanel } from '@/components/EntryPanels';
import { EntrySaveSheets } from '@/components/EntrySaveSheets';
import { LeaveQuestion } from '@/components/LeaveQuestion';
import { Notice } from '@/components/Notice';
import { WalletAmount } from '@/components/WalletAmount';
import type { WalletOption } from '@/components/WalletPicker';
import { amountProblem } from '@/domain/records/entryAmount';
import { hasEntryInput, type EntryForm, type WalletSide } from '@/domain/records/entryForm';
import { changeEntry } from '@/domain/records/entryState';
import type { InputProblems } from '@/domain/records/inputError';
import { PaymentOverLeftError } from '@/domain/records/paymentErrors';
import { formatMoney, type Money } from '@/domain/money';
import type { ExpenseRefund } from '@/data/records/refunds';
import { useChangeRecord } from '@/hooks/queries/useRecords';
import { useEntrySave } from '@/hooks/useEntrySave';
import type { ScrollReason } from '@/hooks/useFormScroll';
import { useLeaveQuestion } from '@/hooks/useLeaveQuestion';
import { useToday } from '@/hooks/useToday';
import { useWalletAddition } from '@/hooks/useWalletAddition';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { ChangeFields } from './ChangeFields';
import { ChangePage } from './ChangePage';
import { keptParts, refundBlocks } from './refundChange';
import { useBillPayments } from './useBillPayments';

interface ChangeRecordProps {
  id: string;
  start: EntryForm;
  wallets: readonly WalletOption[];
  categories: readonly CategoryOption[];
  feeCategory: string;
  refunds: readonly ExpenseRefund[];
}

export function ChangeRecord({
  id,
  start,
  wallets,
  categories,
  feeCategory,
  refunds,
}: ChangeRecordProps) {
  const router = useRouter();
  const today = useToday();
  const [{ form, problems }, change] = useReducer(changeEntry, { form: start, problems: {} });
  const [firstForm] = useState(form);
  const leaving = useLeaveQuestion(hasEntryInput(form, firstForm));
  const [panel, setPanel] = useState<EntryPanel | null>(null);
  const [reveal, setReveal] = useState<ScrollReason>();
  const blocks = refundBlocks(start, form, refunds, today);
  const isPayment = useBillPayments().has(id);
  const [overLeft, setOverLeft] = useState<{ left: Money; amount: EntryForm['amount'] }>();
  const found = errorTextsOf(problems, form.type);
  const errors = {
    ...found,
    destinationWallet:
      isPayment && problems.destinationWallet === 'missing'
        ? t('recordHistory.billNeedsCard')
        : found.destinationWallet,
    amount:
      blocks.amount ??
      found.amount ??
      (overLeft?.amount === form.amount
        ? t('recordHistory.billOverLeft', { amount: formatMoney(overLeft.left) })
        : undefined),
    category: blocks.category ?? found.category,
    date: blocks.date ?? found.date,
  };
  const isBlocked = Object.keys(blocks).length > 0;

  const showProblems = (found: InputProblems) => {
    change({ change: 'problems', problems: found });
    setReveal({ mark: 'problem' });
  };
  const saving = useEntrySave({
    id,
    readForm: () => form,
    mutation: useChangeRecord(),
    onSaved: ({ activated, warnings }) => {
      leaving.allowLeave();
      router.dismissTo({
        pathname: '/records/[id]',
        params: { id, ...activatedParams(activated), ...warnedParams(warnings) },
      });
    },
    onProblems: showProblems,
    onRefused: (error) => {
      if (!(error instanceof PaymentOverLeftError)) return false;
      setOverLeft({ left: error.left, amount: form.amount });
      setReveal({ mark: 'problem' });
      return true;
    },
  });

  const startAddition = useWalletAddition(wallets, (side, walletId) =>
    change({ change: side, walletId }),
  );

  const open = (next: EntryPanel) => {
    Keyboard.dismiss();
    setPanel(next);
  };
  const addWallet = (side: WalletSide) => {
    setPanel(null);
    startAddition(side);
  };
  const openSplit = () => {
    const amount = amountProblem(form.amount);
    if (amount) showProblems({ ...problems, amount });
    setPanel(amount ? null : 'split');
  };

  return (
    <>
      <ChangePage reason={reveal}>
        <WalletAmount
          label={t('recordEntry.amount')}
          value={form.amount}
          onChange={(amount) => change({ change: 'amount', amount })}
        />
        {errors.amount && (
          <View style={styles.inset}>
            <Notice kind="error" text={errors.amount} />
          </View>
        )}
        <ChangeFields
          form={form}
          wallets={wallets}
          categories={categories}
          feeCategory={feeCategory}
          errors={errors}
          onChange={change}
          onOpen={open}
        />
        <View style={[styles.inset, styles.footer]}>
          <Button
            label={t('recordHistory.saveChange')}
            isBusy={saving.isSaving}
            isDisabled={isBlocked}
            onPress={() => {
              Keyboard.dismiss();
              saving.save();
            }}
          />
        </View>
      </ChangePage>
      <EntryPanels
        panel={panel}
        form={form}
        today={today}
        wallets={wallets}
        categories={categories}
        onChange={change}
        onAddWallet={addWallet}
        onSplit={openSplit}
        kept={keptParts(refunds)}
        onClose={() => setPanel(null)}
      />
      <EntrySaveSheets
        saving={saving}
        wallets={wallets}
        date={form.date}
        today={today}
        onChangeDate={() => setPanel('date')}
      />
      <LeaveQuestion question={leaving} />
    </>
  );
}

const styles = StyleSheet.create({
  inset: { paddingHorizontal: margin.button },
  footer: { marginTop: 'auto' },
});
