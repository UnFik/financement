import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatMoney, pressKey, type KeypadKey, type Money } from '@/domain/money';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { gap, inset, radius, textStyles, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface KeypadProps {
  value: Money;
  label: string;
  deleteLabel: string;
  children?: ReactNode;
  footer?: ReactNode;
  onChange: (value: Money) => void;
}

const ROWS: readonly (readonly KeypadKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'delete'],
];

const FULL_SIZE_DIGITS = 7;
const LONG_AMOUNT_SIZES = [46, 42, 38, 36, 33];

function amountSize(amount: string) {
  const extraDigits = amount.replace(/\D/g, '').length - FULL_SIZE_DIGITS;
  return LONG_AMOUNT_SIZES[extraDigits - 1] ?? textStyles.amountEntry.fontSize;
}

export function Keypad({ value, label, deleteLabel, children, footer, onChange }: KeypadProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.page}>
      <ScrollView
        style={styles.entry}
        contentContainerStyle={styles.entryContent}
        keyboardShouldPersistTaps="handled"
      >
        <EntryAmount value={value} label={label} />
        {children}
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={[styles.panel, { backgroundColor: colors.panel }]}>
        <Keys value={value} deleteLabel={deleteLabel} onChange={onChange} />
        {footer}
      </SafeAreaView>
    </View>
  );
}

export function EntryAmount({ value, label }: Pick<KeypadProps, 'value' | 'label'>) {
  const amount = formatMoney(value);
  const name = `${label}, ${amount}`;
  useAnnouncement(name, { interrupts: true });
  return (
    <View style={styles.amountArea}>
      <AppText
        variant="amountEntry"
        numberOfLines={1}
        adjustsFontSizeToFit
        accessibilityLabel={name}
        accessibilityLiveRegion="polite"
        style={[styles.amount, { fontSize: amountSize(amount) }]}
      >
        {amount}
      </AppText>
    </View>
  );
}

export function Keys({
  value,
  deleteLabel,
  onChange,
}: Pick<KeypadProps, 'value' | 'deleteLabel' | 'onChange'>) {
  const { colors } = useTheme();
  const press = (key: KeypadKey) => {
    const next = pressKey(value, key);
    if (next.amount !== value.amount) onChange(next);
  };
  return (
    <View style={styles.keys}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === 'delete' ? deleteLabel : key}
              onPress={() => press(key)}
              style={({ pressed }) => [
                styles.key,
                { backgroundColor: colors[pressed ? 'tint' : 'key'] },
              ]}
            >
              {key === 'delete' ? (
                <Icon name="backspace" />
              ) : (
                <AppText variant={key === '000' ? 'keyTriple' : 'keyDigit'}>{key}</AppText>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  entry: { flex: 1 },
  entryContent: { flexGrow: 1, justifyContent: 'center', gap: gap.stack, padding: inset.row },
  amountArea: {
    minHeight: textStyles.amountEntry.fontSize * 1.4,
    justifyContent: 'center',
    marginHorizontal: -gap.inline,
  },
  amount: { textAlign: 'center' },
  panel: {
    gap: gap.inline,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: inset.row,
  },
  keys: { gap: gap.inline },
  row: { flexDirection: 'row', gap: gap.inline },
  key: {
    flex: 1,
    minHeight: touchTarget + gap.inline,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.choice,
  },
});
