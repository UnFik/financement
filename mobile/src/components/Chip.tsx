import { Pressable, StyleSheet } from 'react-native';
import { gap, inset, radius, touchTarget, useTheme, type ColorName } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface ChipProps {
  label: string;
  isSelected?: boolean;
  isDisabled?: boolean;
  opensChoices?: boolean;
  onPress: () => void;
}

export function Chip({
  label,
  isSelected = false,
  isDisabled = false,
  opensChoices = false,
  onPress,
}: ChipProps) {
  const color: ColorName = isDisabled ? 'muted' : isSelected ? 'onPrimary' : 'ink';
  return (
    <ChipFrame
      label={label}
      color={color}
      background={isSelected && !isDisabled ? 'primary' : 'surface'}
      pressed={isSelected ? 'pressed' : 'tint'}
      icon={isSelected ? 'check' : undefined}
      endIcon={opensChoices ? 'down' : undefined}
      isSelected={isSelected}
      isDisabled={isDisabled}
      onPress={onPress}
    />
  );
}

interface AddChipProps {
  label: string;
  onPress: () => void;
}

export function AddChip({ label, onPress }: AddChipProps) {
  return (
    <ChipFrame
      label={label}
      color="ink"
      background="canvas"
      pressed="tint"
      border="border"
      icon="add"
      onPress={onPress}
    />
  );
}

interface ChipFrameProps {
  label: string;
  color: ColorName;
  background: ColorName;
  pressed: ColorName;
  border?: ColorName;
  icon?: IconName;
  endIcon?: IconName;
  isSelected?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
}

function ChipFrame({
  label,
  color,
  background,
  pressed: pressedBackground,
  border = background,
  icon,
  endIcon,
  isSelected,
  isDisabled,
  onPress,
}: ChipFrameProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: isSelected, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: colors[pressed ? pressedBackground : background],
          borderColor: colors[border],
        },
      ]}
    >
      {icon && <Icon name={icon} size={18} color={color} />}
      <AppText variant="bodyLabel" color={color} style={styles.label}>
        {label}
      </AppText>
      {endIcon && <Icon name={endIcon} color={color} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap.inline,
    borderRadius: radius.choice,
    borderWidth: 1.5,
    paddingHorizontal: inset.row,
    paddingVertical: gap.inline,
  },
  label: { flexShrink: 1 },
});
