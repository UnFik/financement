import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';

type TextProps = ComponentProps<typeof AppText>;

export function AmountText({ style, ...props }: TextProps) {
  return (
    <AppText {...props} numberOfLines={1} adjustsFontSizeToFit style={[styles.amount, style]} />
  );
}

interface AmountLineProps extends Pick<TextProps, 'variant' | 'color'> {
  before?: string;
  amount: string;
}

export function AmountLine({ before, amount, ...look }: AmountLineProps) {
  return (
    <View
      style={styles.line}
      accessible
      accessibilityLabel={before ? `${before} · ${amount}` : amount}
    >
      {before && <AppText {...look}>{`${before} · `}</AppText>}
      <AmountText {...look}>{amount}</AmountText>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', flexWrap: 'wrap', maxWidth: '100%' },
  amount: { flexShrink: 1, maxWidth: '100%' },
});
