import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { AmountText } from '@/components/AmountText';
import { isLargeText } from '@/components/largeText';
import { gap, inset, margin, radius, useTheme } from '@/theme';
import type { GroupOptionView } from './budgetViews';

interface GroupOptionsProps {
  label: string;
  options: readonly GroupOptionView[];
  selectedId?: string;
  onSelect: (id: string) => void;
}

export function GroupOptions({ label, options, selectedId, onSelect }: GroupOptionsProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.list}>
      {options.map((option) => (
        <GroupOption
          key={option.id}
          option={option}
          isSelected={option.id === selectedId}
          onPress={() => onSelect(option.id)}
        />
      ))}
    </View>
  );
}

interface GroupOptionProps {
  option: GroupOptionView;
  isSelected: boolean;
  onPress: () => void;
}

function GroupOption({ option, isSelected, onPress }: GroupOptionProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const isLarge = isLargeText(fontScale);
  const { title, state, lines } = option;
  const stateText = (
    <AppText variant="detailCaption" color={isSelected ? 'focus' : 'muted'}>
      {state}
    </AppText>
  );
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={[
        title,
        state,
        ...lines.map(({ label, value, detail }) => `${label} ${value}, ${detail}`),
      ].join(', ')}
      aria-selected={isSelected}
      aria-checked={isSelected}
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: colors[isSelected ? 'tint' : 'surface'],
          borderColor: isSelected ? colors.focus : 'transparent',
        },
      ]}
    >
      <View style={styles.head}>
        <View style={styles.names}>
          <AppText variant="bodyLabel">{title}</AppText>
          {isLarge && stateText}
        </View>
        {!isLarge && stateText}
        <View style={[styles.mark, { borderColor: colors[isSelected ? 'focus' : 'border'] }]}>
          {isSelected && <View style={[styles.dot, { backgroundColor: colors.focus }]} />}
        </View>
      </View>
      {lines.map((line) => (
        <View key={line.label}>
          <View style={isLarge ? undefined : styles.line}>
            <AppText variant="detailCaption" style={styles.names}>
              {line.label}
            </AppText>
            <AmountText variant="detailStrong">{line.value}</AmountText>
          </View>
          <AppText variant="detailCaption" color="muted">
            {line.detail}
          </AppText>
        </View>
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { gap: gap.inline, paddingHorizontal: margin.card },
  card: { gap: gap.inline, borderRadius: radius.card, borderWidth: 2, padding: inset.row },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: gap.inline },
  line: { flexDirection: 'row', gap: gap.stack },
  names: { flexGrow: 1, flexShrink: 1 },
  mark: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 2,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
