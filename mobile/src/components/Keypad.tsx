import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { formatMoney, type KeypadKey, type Money } from '@/domain/money';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { useScrollMark } from '@/hooks/useFormScroll';
import { gap, radius, textStyles, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

interface EntryAmountProps {
  value: Money;
  label: string;
  largestScale?: number;
}

interface KeysProps {
  deleteLabel: string;
  isCompact?: boolean;
  onPress: (key: KeypadKey) => void;
}

const ROWS: readonly (readonly KeypadKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'delete'],
];

const LARGEST_KEY_TEXT = 1.5;
const LARGEST_COMPACT_KEY_TEXT = 1.3;
const FULL_SIZE_DIGITS = 7;
const LONG_AMOUNT_SIZES = [46, 42, 38, 36, 33];
const AMOUNT_HEIGHT = textStyles.amountEntry.fontSize * 1.4;

function amountSize(amount: string) {
  const extraDigits = amount.replace(/\D/g, '').length - FULL_SIZE_DIGITS;
  return LONG_AMOUNT_SIZES[extraDigits - 1] ?? textStyles.amountEntry.fontSize;
}

export function EntryAmount({ value, label, largestScale }: EntryAmountProps) {
  const amount = formatMoney(value);
  const name = `${label}, ${amount}`;
  const mark = useScrollMark('amount');
  useAnnouncement(name, { interrupts: true });
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(fontScale, largestScale ?? fontScale);
  return (
    <View ref={mark} style={[styles.amountArea, { minHeight: AMOUNT_HEIGHT * scale }]}>
      <AppText
        variant="amountEntry"
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={largestScale}
        accessibilityLabel={name}
        accessibilityLiveRegion="polite"
        style={[styles.amount, { fontSize: amountSize(amount) }]}
      >
        {amount}
      </AppText>
    </View>
  );
}

export function Keys({ deleteLabel, isCompact = false, onPress }: KeysProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.keys}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === 'delete' ? deleteLabel : key}
              onPress={() => onPress(key)}
              style={({ pressed }) => [
                styles.key,
                isCompact && styles.compactKey,
                { backgroundColor: colors[pressed ? 'tint' : 'key'] },
              ]}
            >
              {key === 'delete' ? (
                <Icon name="backspace" />
              ) : (
                <AppText
                  variant={key === '000' ? 'keyTriple' : 'keyDigit'}
                  maxFontSizeMultiplier={isCompact ? LARGEST_COMPACT_KEY_TEXT : LARGEST_KEY_TEXT}
                >
                  {key}
                </AppText>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  amountArea: {
    justifyContent: 'center',
    marginHorizontal: -gap.inline,
  },
  amount: { textAlign: 'center' },
  keys: { gap: gap.inline },
  row: { flexDirection: 'row', gap: gap.inline },
  key: {
    flex: 1,
    minHeight: touchTarget + gap.inline,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.choice,
  },
  compactKey: { minHeight: touchTarget },
});
