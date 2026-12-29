import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';

interface FilterChipProps {
  label: string;
  accessibilityLabel: string;
  isActive: boolean;
  isCompact: boolean;
  onPress: () => void;
}

const ICON = { usual: 16, compact: 14 };
const COMPACT_PADDING = 6;

export function FilterChip({
  label,
  accessibilityLabel,
  isActive,
  isCompact,
  onPress,
}: FilterChipProps) {
  const { colors } = useTheme();
  const icon = ICON[isCompact ? 'compact' : 'usual'];
  const { width } = useWindowDimensions();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-selected={isActive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          paddingHorizontal: isCompact ? COMPACT_PADDING : gap.inline,
          flexShrink: isActive ? 1 : 0,
          maxWidth: width - 2 * margin.card,
          backgroundColor: colors[pressed || isActive ? 'tint' : 'surface'],
          borderColor: colors[isActive ? 'focus' : 'surface'],
        },
      ]}
    >
      {isActive && <Icon name="check" size={icon} color="focus" />}
      <AppText variant="detailValue" numberOfLines={1} style={styles.label}>
        {label}
      </AppText>
      <Icon name="down" size={icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexGrow: 1,
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.choice,
    borderWidth: 1.5,
    paddingVertical: gap.inline,
  },
  label: { flexGrow: 1, flexShrink: 1 },
});
