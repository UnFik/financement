import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { IconTile } from '@/components/IconTile';
import { gap, margin, radius, touchTarget, useTheme } from '@/theme';

interface ReminderSwitchProps {
  title: string;
  detail: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

export function ReminderSwitch({ title, detail, isOn, onChange }: ReminderSwitchProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessible
      accessibilityRole="switch"
      accessibilityLabel={`${title}, ${detail}`}
      accessibilityState={{ checked: isOn }}
      onPress={() => onChange(!isOn)}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.tint }]}
    >
      <IconTile name="calendar" tone="lilac" />
      <View style={styles.texts}>
        <AppText variant="bodyLead">{title}</AppText>
        <AppText variant="detailCaption" color="muted">
          {detail}
        </AppText>
      </View>
      <View aria-hidden pointerEvents="none">
        <Switch
          accessibilityLabel={title}
          value={isOn}
          trackColor={{ true: colors.positive, false: colors.muted }}
          thumbColor={colors.surface}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    borderRadius: radius.card,
    paddingHorizontal: margin.row,
    paddingVertical: gap.stack,
  },
  texts: { flex: 1, gap: gap.inline },
});
