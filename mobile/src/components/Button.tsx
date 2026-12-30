import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { gap, inset, radius, touchTarget, useTheme, type ColorName } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export type ButtonVariant = 'main' | 'second' | 'text' | 'danger';

interface ButtonProps {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  isBusy?: boolean;
  isDisabled?: boolean;
  isCompact?: boolean;
}

interface Look {
  background?: ColorName;
  pressed?: ColorName;
  content: ColorName;
}

const LOOKS: Record<ButtonVariant, Look> = {
  main: { background: 'primary', pressed: 'pressed', content: 'onPrimary' },
  second: { background: 'surface', pressed: 'tint', content: 'ink' },
  text: { pressed: 'tint', content: 'ink' },
  danger: { background: 'alert', content: 'onPrimary' },
};
const DISABLED: Look = { background: 'surface', content: 'muted' };

export function Button({
  label,
  accessibilityLabel = label,
  onPress,
  variant = 'main',
  icon,
  isBusy = false,
  isDisabled = false,
  isCompact = false,
}: ButtonProps) {
  const { colors } = useTheme();
  const look = isDisabled ? DISABLED : LOOKS[variant];
  const isOff = isBusy || isDisabled;
  const colorOf = (name?: ColorName) => (name ? colors[name] : 'transparent');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-busy={isBusy}
      aria-disabled={isOff}
      disabled={isOff}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isCompact && styles.compact,
        { backgroundColor: colorOf(pressed ? (look.pressed ?? look.background) : look.background) },
        pressed && !look.pressed && styles.pressed,
      ]}
    >
      {isBusy && <ActivityIndicator color={colors[look.content]} />}
      {icon && !isBusy && <Icon name={icon} color={look.content} />}
      <AppText variant="bodyStrong" color={look.content} style={styles.label}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap.inline,
    borderRadius: radius.sheet,
    paddingHorizontal: inset.page,
    paddingVertical: inset.row,
  },
  compact: { paddingHorizontal: inset.row, paddingVertical: gap.stack },
  pressed: { opacity: 0.8 },
  label: { flexShrink: 1, textAlign: 'center' },
});
