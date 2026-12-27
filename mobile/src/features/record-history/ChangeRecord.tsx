import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import type { CategoryOption } from '@/components/CategoryPanel';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Notice } from '@/components/Notice';
import { OpeningBalanceQuestion } from '@/components/OpeningBalanceQuestion';
import { WalletAmount } from '@/components/WalletAmount';
import type { WalletOption } from '@/components/WalletPicker';
import { amountProblem } from '@/domain/records/entryAmount';
import type { InputProblems } from '@/domain/records/inputError';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { changeErrors } from './changeErrors';
import { ChangeFields } from './ChangeFields';
import { problemsAfter, type ChangeForm, type FormChange } from './changeForm';
import { ChangePage, type PageScroll } from './ChangePage';
import { ChangePanels, type ChangePanel, type WalletSide } from './ChangePanels';
import { useSaveChange } from './useSaveChange';

interface ChangeRecordProps {
  start: ChangeForm;
  wallets: readonly WalletOption[];
  categories: readonly CategoryOption[];
  feeCategory: string;
}

export function ChangeRecord({ start, wallets, categories, feeCategory }: ChangeRecordProps) {
  const router = useRouter();
  const scroll = useRef<PageScroll>(null);
  const [form, setForm] = useState(start);
  const [problems, setProblems] = useState<InputProblems>({});
  const [panel, setPanel] = useState<ChangePanel | null>(null);
  const [adding, setAdding] = useState<{ side: WalletSide; knownIds: string[] } | null>(null);
  const errors = changeErrors(problems);

  const change = (values: FormChange) => {
    setForm((current) => ({ ...current, ...values }));
    setProblems((current) => problemsAfter(current, values));
  };
  const showProblems = (found: InputProblems) => {
    setProblems(found);
    if (found.amount) scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const saving = useSaveChange(form, showProblems);

  const newWallet = adding && wallets.find(({ id }) => !adding.knownIds.includes(id));
  if (newWallet) {
    setAdding(null);
    change({ [adding.side]: newWallet.id });
  }

  const open = (next: ChangePanel) => {
    Keyboard.dismiss();
    setPanel(next);
  };
  const addWallet = (side: WalletSide) => {
    setPanel(null);
    setAdding({ side, knownIds: wallets.map(({ id }) => id) });
    router.push({ pathname: '/wallets/new', params: { from: 'record' } });
  };
  const openSplit = () => {
    const amount = amountProblem(form.amount);
    if (amount) showProblems({ ...problems, amount });
    setPanel(amount ? null : 'split');
  };
  const walletName = (id: string) => wallets.find((wallet) => wallet.id === id)?.name;

  return (
    <>
      <ChangePage scrollRef={scroll}>
        <WalletAmount
          label={t('recordEntry.amount')}
          value={form.amount}
          onChange={(amount) => change({ amount })}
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
      <ChangePanels
        panel={panel}
        form={form}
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
          name: walletName(walletId) ?? '',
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
