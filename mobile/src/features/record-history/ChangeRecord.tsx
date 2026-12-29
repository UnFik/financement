import { useRouter } from 'expo-router';
import { useReducer, useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { activatedParams } from '@/components/ActivatedWallets';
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
import { useChangeRecord } from '@/hooks/queries/useRecords';
import { useEntrySave } from '@/hooks/useEntrySave';
import { useLeaveQuestion } from '@/hooks/useLeaveQuestion';
import { useToday } from '@/hooks/useToday';
import { useWalletAddition } from '@/hooks/useWalletAddition';
import { t } from '@/i18n';
import { margin } from '@/theme';
import { ChangeFields } from './ChangeFields';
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
  const [{ form, problems }, change] = useReducer(changeEntry, { form: start, problems: {} });
  const [firstForm] = useState(form);
  const leaving = useLeaveQuestion(hasEntryInput(form, firstForm));
  const [panel, setPanel] = useState<EntryPanel | null>(null);
  const errors = errorTextsOf(problems, form.type);

  const showProblems = (found: InputProblems) => {
    change({ change: 'problems', problems: found });
    if (found.amount) scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const saving = useEntrySave({
    id,
    readForm: () => form,
    mutation: useChangeRecord(),
    onSaved: (activated) => {
      leaving.allowLeave();
      router.dismissTo({
        pathname: '/records/[id]',
        params: { id, ...activatedParams(activated) },
      });
    },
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
