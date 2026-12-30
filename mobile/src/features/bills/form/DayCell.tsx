import { Pressable, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { radius, touchTarget, useTheme } from '@/theme';

interface DayCellProps {
  text: string;
  label: string;
  isSelected: boolean;
  onPress: () => void;
}

export function DayCell({ text, label, isSelected, onPress }: DayCellProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      aria-selected={isSelected}
      aria-checked={isSelected}
      onPress={onPress}
      style={({ pressed }) => [
        styles.cell,
        pressed && { backgroundColor: colors.tint },
        isSelected && { backgroundColor: colors.primary },
      ]}
    >
      <AppText
        variant="bodyLabel"
        color={isSelected ? 'onPrimary' : 'ink'}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {text}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: {
    flex: 1,
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
  },
});
