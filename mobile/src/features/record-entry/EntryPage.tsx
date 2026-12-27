import { useRouter } from 'expo-router';
import { useReducer, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EntryAmount, Keys } from '@/components/Keypad';
import { TestNotice } from '@/components/TestNotice';
import type { WalletOption } from '@/components/WalletPicker';
import { useToday } from '@/hooks/useToday';
import { t } from '@/i18n';
import { gap, inset, radius, useTheme } from '@/theme';
import { CategoryAndWallet } from './CategoryAndWallet';
import { changeEntryForm, startEntryForm, type EntryFormStart } from './entryForm';
import { EntryDate } from './EntryDate';
import { EntryHeader } from './EntryHeader';
import { EntryPanels, type CategoryOptions, type EntryPanel } from './EntryPanels';
import { NameField } from './NameField';

interface EntryPageProps {
  start: EntryFormStart;
  wallets: readonly WalletOption[];
  categories: CategoryOptions;
}

const CONTENT_WIDTH = 480;

export function EntryPage({ start, wallets, categories }: EntryPageProps) {
  const { colors } = useTheme();
  const router = useRouter();
  const today = useToday();
  const [form, change] = useReducer(changeEntryForm, start, startEntryForm);
  const [isTyping, setIsTyping] = useState(false);
  const [panel, setPanel] = useState<EntryPanel | null>(null);
  const [knownWalletIds, setKnownWalletIds] = useState<readonly string[] | null>(null);
  const { type, amount, name, date } = form;
  const wallet = wallets.find(({ id }) => id === form.walletIds[type]);
  const options = type === 'transfer' ? [] : categories[type];
  const category = options.find(({ id }) => id === form.categoryId);

  const newWallet = knownWalletIds && wallets.find(({ id }) => !knownWalletIds.includes(id));
  if (newWallet) {
    setKnownWalletIds(null);
    change({ change: 'wallet', walletId: newWallet.id });
  }

  const open = (next: EntryPanel) => {
    Keyboard.dismiss();
    setPanel(next);
  };
  const addWallet = () => {
    setPanel(null);
    setKnownWalletIds(wallets.map(({ id }) => id));
    router.push({ pathname: '/wallets/new', params: { from: 'record' } });
  };

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.page}>
        <EntryHeader
          type={type}
          onSelectType={(next) => change({ change: 'type', type: next })}
          onClose={() => router.back()}
          onOpenCamera={() => router.push('/later/camera')}
          onOpenFavorites={() => router.push({ pathname: '/favorites/[type]', params: { type } })}
        />
        <ScrollView
          style={styles.entry}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.top}>
            <TestNotice isShort />
            <EntryDate date={date} today={today} onPress={() => open('date')} />
          </View>
          <EntryAmount value={amount} label={t('recordEntry.amount')} />
          <NameField
            value={name}
            isFocused={isTyping}
            onChange={(next) => change({ change: 'name', name: next })}
            onFocusChange={setIsTyping}
          />
          {type !== 'transfer' && (
            <CategoryAndWallet
              category={category}
              wallet={wallet}
              onOpenCategories={() => open('category')}
              onOpenWallets={() => open('wallet')}
            />
          )}
        </ScrollView>
        {!isTyping && (
          <SafeAreaView
            edges={['bottom']}
            style={[styles.panel, { backgroundColor: colors.panel }]}
          >
            <View style={styles.keys}>
              <Keys
                value={amount}
                deleteLabel={t('recordEntry.deleteDigit')}
                onChange={(next) => change({ change: 'amount', amount: next })}
              />
            </View>
          </SafeAreaView>
        )}
      </KeyboardAvoidingView>
      <EntryPanels
        panel={panel}
        form={form}
        today={today}
        wallets={wallets}
        categories={categories}
        onChange={change}
        onAddWallet={addWallet}
        onClose={() => setPanel(null)}
      />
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
    maxWidth: CONTENT_WIDTH,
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
  keys: { alignSelf: 'center', width: '100%', maxWidth: CONTENT_WIDTH, gap: gap.inline },
});
