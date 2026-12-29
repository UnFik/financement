import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import type { CategoryOption } from '@/components/CategoryPanel';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { errorTextsOf } from '@/components/entryErrors';
import { EntryPanels, type EntryPanel } from '@/components/EntryPanels';
import { EntrySaveSheets } from '@/components/EntrySaveSheets';
import { EntryAmount, Keys } from '@/components/Keypad';
import { LeaveQuestion } from '@/components/LeaveQuestion';
import { TestNotice } from '@/components/TestNotice';
import type { WalletOption } from '@/components/WalletPicker';
import { changeEntry, startEntry } from '@/domain/records/entryState';
import { amountProblem } from '@/domain/records/entryAmount';
import { hasEntryInput, type EntryFormStart, type WalletSide } from '@/domain/records/entryForm';
import type { CategoryType, EntryType } from '@/domain/records/recordType';
import { useData } from '@/hooks/DataProvider';
import { useSaveRecord } from '@/hooks/queries/useRecords';
import { useEntrySave } from '@/hooks/useEntrySave';
import { useLeaveQuestion } from '@/hooks/useLeaveQuestion';
import { useNewestReducer } from '@/hooks/useNewestReducer';
import { useToday } from '@/hooks/useToday';
import { useWalletAddition } from '@/hooks/useWalletAddition';
import { t } from '@/i18n';
import { contentWidth, gap, inset, radius, useTheme } from '@/theme';
import { CategoryAndWallet } from './CategoryAndWallet';
import { EntryDate } from './EntryDate';
import { EntryFavorites, type FavoriteLists } from './EntryFavorites';
import { EntryHeader } from './EntryHeader';
import { FeeAndWallets } from './FeeAndWallets';
import { FieldError } from './FieldError';
import { NameField } from './NameField';

interface EntryPageProps {
  start: EntryFormStart;
  wallets: readonly WalletOption[];
  categories: Readonly<Record<CategoryType, readonly CategoryOption[]>>;
  feeCategory: string;
  favorites: FavoriteLists;
  picked?: PickedFavorite;
}

interface PickedFavorite {
  readonly pick: string;
  readonly name: string;
}

type PagePanel = EntryPanel | 'oneWallet';

const panelAtStart = (
  type: EntryType | undefined,
  wallets: readonly WalletOption[],
): PagePanel | null => (type === 'transfer' && wallets.length < 2 ? 'oneWallet' : null);

export function EntryPage({
  start,
  wallets,
  categories,
  feeCategory,
  favorites,
  picked,
}: EntryPageProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const today = useToday();
  const { newId } = useData();
  const [id] = useState(newId);
  const [firstState] = useState(() => startEntry(start));
  const { state, change, changeInRender, readNewest } = useNewestReducer(changeEntry, firstState);
  const { form, problems } = state;
  const leaving = useLeaveQuestion(hasEntryInput(form, firstState.form));
  const [isTyping, setIsTyping] = useState(false);
  const [panel, setPanel] = useState(() => panelAtStart(start.type, wallets));
  const [usedPick, setUsedPick] = useState<string>();
  const { type, amount, name, date } = form;
  const wallet = wallets.find((option) => option.id === form.walletIds[type]);
  const destination = wallets.find((option) => option.id === form.destinationWalletId);
  const options = type === 'transfer' ? [] : categories[type];
  const category = options.find((option) => option.id === form.categoryId);

  const errors = errorTextsOf(problems, type);
  const saving = useEntrySave({
    id,
    readForm: () => readNewest().form,
    mutation: useSaveRecord(),
    onSaved: () => {
      leaving.allowLeave();
      router.dismissTo('/');
      router.navigate({ pathname: '/records/[id]/saved', params: { id } });
    },
    onProblems: (found) => change({ change: 'problems', problems: found }),
  });
  const startAddition = useWalletAddition(wallets, (side, walletId) =>
    change({ change: side, walletId }),
  );
  if (picked && picked.pick !== usedPick) {
    setUsedPick(picked.pick);
    changeInRender({ change: 'name', name: picked.name });
  }

  const open = (next: EntryPanel) => {
    Keyboard.dismiss();
    setPanel(next);
  };
  const addWallet = (side: WalletSide) => {
    setPanel(null);
    startAddition(side);
  };

  const openSplit = () => {
    const newest = readNewest();
    const problem = amountProblem(newest.form.amount);
    if (problem) {
      change({ change: 'problems', problems: { ...newest.problems, amount: problem } });
    }
    setPanel(problem ? null : 'split');
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <EntryHeader
          type={type}
          onSelectType={(next) => {
            change({ change: 'type', type: next });
            setPanel(panelAtStart(next, wallets));
          }}
          onClose={() => router.back()}
          onOpenCamera={() => router.navigate('/later/camera')}
          onOpenFavorites={() =>
            router.navigate({ pathname: '/favorites/[type]', params: { type } })
          }
        />
        <ScrollView
          style={styles.entry}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.top}>
            <TestNotice isShort />
            <EntryDate date={date} today={today} onPress={() => open('date')} />
            {errors.date && (
              <FieldError field={t('recordEntry.dateTitle')} text={errors.date} isCentered />
            )}
          </View>
          <View>
            <EntryAmount value={amount} label={t('recordEntry.amount')} />
            {errors.amount && (
              <FieldError field={t('recordEntry.amount')} text={errors.amount} isCentered />
            )}
          </View>
          <NameField
            value={name}
            isFocused={isTyping}
            error={errors.name}
            onChange={(next) => change({ change: 'name', name: next })}
            onFocusChange={setIsTyping}
          />
          <EntryFavorites
            type={type}
            name={name}
            favorites={favorites}
            pageWidth={contentWidth}
            onSelect={(next) => change({ change: 'name', name: next })}
          />
          {type === 'transfer' ? (
            <FeeAndWallets
              amount={amount}
              fee={form.fee}
              feeCategory={feeCategory}
              source={wallet}
              destination={destination}
              feeError={errors.fee}
              sourceError={errors.wallet}
              destinationError={errors.destinationWallet}
              onChangeFee={(fee) => change({ change: 'fee', fee })}
              onOpenSources={() => open('wallet')}
              onOpenDestinations={() => open('destination')}
              onSwap={() => change({ change: 'swap' })}
            />
          ) : (
            <CategoryAndWallet
              category={category}
              partCount={form.parts.length}
              wallet={wallet}
              categoryError={errors.category ?? errors.parts}
              walletError={errors.wallet}
              onOpenCategories={() => open('category')}
              onOpenWallets={() => open('wallet')}
            />
          )}
        </ScrollView>
        <SafeAreaView
          edges={isTyping ? [] : ['bottom']}
          style={[styles.panel, { backgroundColor: colors.panel }]}
        >
          <View style={styles.keys}>
            {!isTyping && (
              <Keys
                deleteLabel={t('recordEntry.deleteDigit')}
                onPress={(key) => change({ change: 'key', key })}
              />
            )}
            <Button
              label={t('common.save')}
              onPress={() => {
                Keyboard.dismiss();
                saving.save();
              }}
            />
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
      <EntryPanels
        panel={panel === 'oneWallet' ? null : panel}
        form={form}
        today={today}
        wallets={wallets}
        categories={options}
        onChange={change}
        onAddWallet={addWallet}
        onSplit={openSplit}
        onClose={() => setPanel(null)}
      />
      <ConfirmSheet
        isOpen={panel === 'oneWallet'}
        icon="wallet"
        question={t('recordEntry.oneWallet')}
        effect={t('recordEntry.oneWalletText')}
        confirmLabel={t('recordEntry.walletAdd')}
        cancelLabel={t('common.cancel')}
        onConfirm={() => addWallet(form.walletIds.transfer ? 'destination' : 'wallet')}
        onCancel={() => setPanel(null)}
      />
      <EntrySaveSheets
        saving={saving}
        wallets={wallets}
        date={date}
        today={today}
        onChangeDate={() => open('date')}
      />
      <LeaveQuestion question={leaving} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  entry: { flex: 1 },
  content: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: contentWidth,
    justifyContent: 'center',
    gap: gap.inline,
    paddingHorizontal: inset.row,
    paddingBottom: inset.row,
  },
  top: { alignItems: 'center' },
  panel: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: inset.row,
  },
  keys: { alignSelf: 'center', width: '100%', maxWidth: contentWidth, gap: gap.stack },
});
