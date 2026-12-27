import { useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import type { CategoryOption } from '@/components/CategoryPanel';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { errorTextsOf } from '@/components/entryErrors';
import { EntryPanels, type EntryPanel } from '@/components/EntryPanels';
import { Notice } from '@/components/Notice';
import { OpeningBalanceQuestion } from '@/components/OpeningBalanceQuestion';
import { WalletAmount } from '@/components/WalletAmount';
import type { WalletOption } from '@/components/WalletPicker';
import { amountProblem } from '@/domain/records/entryAmount';
import {
  changeEntryForm,
  type EntryForm,
  type EntryFormAction,
  type WalletSide,
} from '@/domain/records/entryForm';
import type { InputProblems } from '@/domain/records/inputError';
import { useToday } from '@/hooks/useToday';
import { useWalletAddition } from '@/hooks/useWalletAddition';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { ChangeFields } from './ChangeFields';
import { problemsAfter } from './changeForm';
import { ChangePage, type PageScroll } from './ChangePage';
import { useSaveChange } from './useSaveChange';

interface ChangeRecordProps {
  id: string;
  start: EntryForm;
  wallets: readonly WalletOption[];
  categories: readonly CategoryOption[];
  feeCategory: string;
}

export function ChangeRecord({ id, start, wallets, categories, feeCategory }: ChangeRecordProps) {
  const today = useToday();
  const scroll = useRef<PageScroll>(null);
  const [form, setForm] = useState(start);
  const [problems, setProblems] = useState<InputProblems>({});
  const [panel, setPanel] = useState<EntryPanel | null>(null);
  const errors = errorTextsOf(problems);

  const change = (action: EntryFormAction) => {
    setForm((current) => changeEntryForm(current, action));
    setProblems((current) => problemsAfter(current, action.change));
  };
  const showProblems = (found: InputProblems) => {
    setProblems(found);
    if (found.amount) scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const saving = useSaveChange(id, form, showProblems);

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
      <ChangePage scrollRef={scroll}>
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
        onClose={() => setPanel(null)}
      />
      <OpeningBalanceQuestion
        isOpen={saving.sheet === 'opening'}
        wallets={saving.openings.map(({ walletId, openingDate }) => ({
          name: wallets.find((wallet) => wallet.id === walletId)?.name ?? '',
          openingDate,
        }))}
        date={form.date}
        isBusy={saving.isSaving}
        onMove={saving.moveAndSave}
        onChangeDate={() => {
          saving.closeSheet();
          setPanel('date');
        }}
      />
      <ConfirmSheet
        isOpen={saving.sheet === 'failure'}
        icon="warning"
        question={t('recordEntry.saveFailed')}
        effect={t('recordEntry.saveFailedText')}
        confirmLabel={t('common.retry')}
        cancelLabel={t('recordEntry.saveFailedBack')}
        isBusy={saving.isSaving}
        onConfirm={saving.saveAgain}
        onCancel={saving.closeSheet}
      />
    </>
  );
}

const styles = StyleSheet.create({
  inset: { paddingHorizontal: margin.button },
  footer: { marginTop: 'auto' },
});
