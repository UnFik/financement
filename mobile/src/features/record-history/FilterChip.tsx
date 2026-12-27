import { Pressable, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { gap, radius, touchTarget, useTheme } from '@/theme';

interface FilterChipProps {
  label: string;
  accessibilityLabel: string;
  isActive: boolean;
  onPress: () => void;
}

const ICON = 18;

export function FilterChip({ label, accessibilityLabel, isActive, onPress }: FilterChipProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-selected={isActive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: colors[pressed || isActive ? 'tint' : 'surface'],
          borderColor: colors[isActive ? 'focus' : 'surface'],
        },
      ]}
    >
      {isActive && <Icon name="check" size={ICON} color="focus" />}
      <AppText variant="bodyLabel" style={styles.label}>
        {label}
      </AppText>
      <Icon name="down" size={ICON} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexGrow: 1,
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.inline / 2,
    borderRadius: radius.choice,
    borderWidth: 1.5,
    paddingHorizontal: gap.stack,
    paddingVertical: gap.inline,
  },
  label: { flexGrow: 1, flexShrink: 1 },
});
