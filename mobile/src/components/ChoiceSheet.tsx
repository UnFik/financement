import { Pressable, StyleSheet, View } from 'react-native';
import { gap, inset, margin, touchTarget, useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { IconTile, type IconTone } from './IconTile';
import { ListRow } from './ListRow';
import { Sheet } from './Sheet';

export interface Choice<Value extends string> {
  value: Value;
  title: string;
  detail?: string;
  icon?: IconName;
  tone?: IconTone;
}

interface ChoiceSheetProps<Value extends string> {
  isOpen: boolean;
  title: string;
  text?: string;
  closeLabel: string;
  choices: readonly Choice<Value>[];
  selected?: Value;
  action?: {
    title: string;
    detail?: string;
    icon: IconName;
    tone?: IconTone;
    onPress: () => void;
  };
  onSelect: (value: Value) => void;
  onClose: () => void;
}

export function ChoiceSheet<Value extends string>({
  isOpen,
  title,
  text,
  closeLabel,
  choices,
  selected,
  action,
  onSelect,
  onClose,
}: ChoiceSheetProps<Value>) {
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={onClose}
      outside={{ label: closeLabel, onPress: onClose }}
    >
      <View style={styles.texts}>
        <AppText variant="titleDialog" accessibilityRole="header" style={styles.center}>
          {title}
        </AppText>
        {text && (
          <AppText variant="detailCaption" color="muted" style={styles.center}>
            {text}
          </AppText>
        )}
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel={title}>
        {choices.map((choice) => (
          <ChoiceRow
            key={choice.value}
            choice={choice}
            isSelected={choice.value === selected}
            onPress={() => onSelect(choice.value)}
          />
        ))}
      </View>
      {action && <ListRow {...action} hasArrow />}
    </Sheet>
  );
}

interface ChoiceRowProps {
  choice: Choice<string>;
  isSelected: boolean;
  onPress: () => void;
}

function ChoiceRow({ choice, isSelected, onPress }: ChoiceRowProps) {
  const { colors } = useTheme();
  const { title, detail, icon, tone } = choice;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={[title, detail].filter(Boolean).join(', ')}
      accessibilityState={{ selected: isSelected, checked: isSelected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.tint }]}
    >
      {icon && <IconTile name={icon} tone={tone} />}
      <View style={styles.names}>
        <AppText variant="bodyLead">{title}</AppText>
        {detail && (
          <AppText variant="detailCaption" color="muted">
            {detail}
          </AppText>
        )}
      </View>
      <View
        style={[
          styles.mark,
          isSelected
            ? { backgroundColor: colors.primary, borderColor: colors.primary }
            : { borderColor: colors.border },
        ]}
      >
        {isSelected && <Icon name="check" size={14} color="onPrimary" />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: inset.page },
  center: { textAlign: 'center' },
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    paddingHorizontal: margin.row,
    paddingVertical: gap.stack,
  },
  names: { flex: 1 },
  mark: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 2,
  },
});
