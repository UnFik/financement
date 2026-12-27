import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import type { CategoryOption } from '@/components/CategoryPanel';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Notice } from '@/components/Notice';
import { OpeningBalanceQuestion } from '@/components/OpeningBalanceQuestion';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { WalletAmount } from '@/components/WalletAmount';
import type { WalletOption } from '@/components/WalletPicker';
import { partsOf } from '@/domain/localDate';
import { amountProblem } from '@/domain/records/entryAmount';
import type { InputProblems } from '@/domain/records/inputError';
import { formatDate, t } from '@/i18n';
import { margin } from '@/theme';
import { changeErrors } from './changeErrors';
import { problemsAfter, type ChangeForm, type FormChange } from './changeForm';
import { ChangePage, type PageScroll } from './ChangePage';
import { ChangePanels, type ChangePanel } from './ChangePanels';
import { LinkedField } from './LinkedField';
import { useSaveChange } from './useSaveChange';

interface ChangeRecordProps {
  start: ChangeForm;
  wallets: readonly WalletOption[];
  categories: readonly CategoryOption[];
}

export function ChangeRecord({ start, wallets, categories }: ChangeRecordProps) {
  const router = useRouter();
  const scroll = useRef<PageScroll>(null);
  const [form, setForm] = useState(start);
  const [problems, setProblems] = useState<InputProblems>({});
  const [panel, setPanel] = useState<ChangePanel | null>(null);
  const [knownWalletIds, setKnownWalletIds] = useState<readonly string[] | null>(null);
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

  const newWallet = knownWalletIds && wallets.find(({ id }) => !knownWalletIds.includes(id));
  if (newWallet) {
    setKnownWalletIds(null);
    change({ walletId: newWallet.id });
  }

  const open = (next: ChangePanel) => {
    Keyboard.dismiss();
    setPanel(next);
  };
  const addWallet = () => {
    setPanel(null);
    setKnownWalletIds(wallets.map(({ id }) => id));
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
        <View>
          <LinkedField>
            <TextField
              label={t('recordEntry.name')}
              icon="text"
              value={form.name}
              placeholder={t('recordEntry.namePlaceholder')}
              error={errors.name}
              returnKeyType="done"
              onChangeText={(name) => change({ name })}
            />
          </LinkedField>
          <LinkedField>
            <SelectField
              label={t('recordHistory.date')}
              icon="calendar"
              tone="orange"
              value={formatDate(partsOf(form.date), 'dayMonthYear')}
              placeholder={t('recordEntry.dateChange')}
              error={errors.date}
              onPress={() => open('date')}
            />
          </LinkedField>
          <LinkedField>
            <SelectField
              label={t('recordHistory.wallet')}
              icon="wallet"
              value={walletName(form.walletId)}
              placeholder={t('recordEntry.walletTitle')}
              onPress={() => open('wallet')}
            />
          </LinkedField>
          <LinkedField isLast>
            <SelectField
              label={t('recordHistory.category')}
              icon="category"
              tone="rose"
              value={
                form.parts.length > 0
                  ? t('recordEntry.savedSplit', { count: form.parts.length })
                  : categories.find(({ id }) => id === form.categoryId)?.name
              }
              placeholder={t('recordEntry.categoryExpenseTitle')}
              error={errors.parts}
              onPress={() => open('category')}
            />
          </LinkedField>
        </View>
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
