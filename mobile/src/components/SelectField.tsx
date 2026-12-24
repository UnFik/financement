import { Pressable, StyleSheet } from 'react-native';
import { gap, radius, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { FieldFrame, type FieldProps } from './FieldFrame';
import { Icon } from './Icon';

interface SelectFieldProps extends FieldProps {
  value?: string;
  placeholder: string;
  onPress: () => void;
}

export function SelectField({
  label,
  icon,
  tone,
  help,
  error,
  value,
  placeholder,
  onPress,
}: SelectFieldProps) {
  const { colors } = useTheme();
  const text = value ?? placeholder;
  return (
    <FieldFrame label={label} icon={icon} tone={tone} help={help} error={error}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${text}`}
        accessibilityHint={error ?? help}
        onPress={onPress}
        style={({ pressed }) => [styles.value, pressed && { backgroundColor: colors.tint }]}
      >
        <AppText variant="titleItem" color={value ? 'ink' : 'muted'} style={styles.text}>
          {text}
        </AppText>
        <Icon name="down" color="muted" />
      </Pressable>
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  value: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline,
    borderRadius: radius.tile,
  },
  text: { flex: 1 },
});
