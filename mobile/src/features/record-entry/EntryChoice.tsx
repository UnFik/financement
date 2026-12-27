import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { gap, radius, touchTarget, useTheme } from '@/theme';
import { FieldError } from './FieldError';

interface EntryChoiceProps {
  label: string;
  value: string;
  showsLabel?: boolean;
  error?: string;
  picture?: ReactNode;
  onPress: () => void;
}

export function EntryChoice({
  label,
  value,
  showsLabel = false,
  error,
  picture,
  onPress,
}: EntryChoiceProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[label, value, error].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, pressed && { backgroundColor: colors.tint }]}
    >
      {picture}
      <View style={styles.texts}>
        {showsLabel && (
          <AppText variant="detailCaption" color="muted">
            {label}
          </AppText>
        )}
        <AppText variant="bodyLead">{value}</AppText>
        {error && <FieldError field={label} text={error} />}
      </View>
      <Icon name="down" size={20} color="muted" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: {
    minHeight: touchTarget,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline,
    borderRadius: radius.tile,
    paddingVertical: gap.inline / 2,
  },
  texts: { flexShrink: 1 },
});
