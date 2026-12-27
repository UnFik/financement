import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { activatedParams } from '@/components/ActivatedWallets';
import { Button } from '@/components/Button';
import type { CategoryOption } from '@/components/CategoryPanel';
import { errorTextsOf } from '@/components/entryErrors';
import { EntryPanels, type EntryPanel } from '@/components/EntryPanels';
import { EntrySaveSheets } from '@/components/EntrySaveSheets';
import { Notice } from '@/components/Notice';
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
import { useChangeRecord } from '@/hooks/queries/useRecords';
import { useEntrySave } from '@/hooks/useEntrySave';
import { useToday } from '@/hooks/useToday';
import { useWalletAddition } from '@/hooks/useWalletAddition';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { ChangeFields } from './ChangeFields';
import { problemsAfter } from './changeForm';
import { ChangePage, type PageScroll } from './ChangePage';

interface ChangeRecordProps {
  id: string;
  start: EntryForm;
  wallets: readonly WalletOption[];
  categories: readonly CategoryOption[];
  feeCategory: string;
}

export function ChangeRecord({ id, start, wallets, categories, feeCategory }: ChangeRecordProps) {
  const router = useRouter();
  const today = useToday();
  const scroll = useRef<PageScroll>(null);
  const [form, setForm] = useState(start);
  const [problems, setProblems] = useState<InputProblems>({});
  const [panel, setPanel] = useState<EntryPanel | null>(null);
  const errors = errorTextsOf(problems, form.type);

  const change = (action: EntryFormAction) => {
    setForm((current) => changeEntryForm(current, action));
    setProblems((current) => problemsAfter(current, action.change));
  };
  const showProblems = (found: InputProblems) => {
    setProblems(found);
    if (found.amount) scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const saving = useEntrySave({
    id,
    form,
    mutation: useChangeRecord(),
    onSaved: (activated) =>
      router.dismissTo({
        pathname: '/records/[id]',
        params: { id, ...activatedParams(activated) },
      }),
    onProblems: showProblems,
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
      <EntrySaveSheets
        saving={saving}
        wallets={wallets}
        date={form.date}
        onChangeDate={() => setPanel('date')}
      />
    </>
  );
}

const styles = StyleSheet.create({
  inset: { paddingHorizontal: margin.button },
  footer: { marginTop: 'auto' },
});
