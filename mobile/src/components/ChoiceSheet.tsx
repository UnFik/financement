import { Pressable, StyleSheet, View } from 'react-native';
import { gap, inset, margin, radius, touchTarget, useTheme } from '@/theme';
import { AmountLine } from './AmountText';
import { AppText } from './AppText';
import type { IconName } from './Icon';
import { IconTile, type IconTone } from './IconTile';
import { ListRow } from './ListRow';
import { Sheet } from './Sheet';

export interface Choice<Value extends string> {
  value: Value;
  title: string;
  detail?: string;
  detailAmount?: string;
  icon?: IconName;
  tone?: IconTone;
  disabledReason?: string;
}

interface ChoiceListProps<Value extends string> {
  title: string;
  text?: string;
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
}

interface ChoiceSheetProps<Value extends string> extends ChoiceListProps<Value> {
  isOpen: boolean;
  closeLabel: string;
  onClose: () => void;
}

export function ChoiceSheet<Value extends string>({
  isOpen,
  closeLabel,
  onClose,
  ...list
}: ChoiceSheetProps<Value>) {
  return (
    <Sheet
      isOpen={isOpen}
      onRequestClose={onClose}
      outside={{ label: closeLabel, onPress: onClose }}
    >
      <ChoiceList {...list} />
    </Sheet>
  );
}

export function ChoiceList<Value extends string>({
  title,
  text,
  choices,
  selected,
  action,
  onSelect,
}: ChoiceListProps<Value>) {
  return (
    <>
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
      {action && (
        <View style={styles.action}>
          <ListRow {...action} hasArrow />
        </View>
      )}
    </>
  );
}

interface ChoiceRowProps {
  choice: Choice<string>;
  isSelected: boolean;
  isCard?: boolean;
  onPress: () => void;
}

export function ChoiceRow({ choice, isSelected, isCard = false, onPress }: ChoiceRowProps) {
  const { colors } = useTheme();
  const { title, detail, detailAmount, icon, tone, disabledReason } = choice;
  const isDisabled = Boolean(disabledReason);
  const line = [detail, detailAmount].filter(Boolean).join(' · ');
  const details = [line, disabledReason].filter(Boolean);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={[title, ...details].join(', ')}
      aria-selected={isSelected}
      aria-checked={isSelected}
      aria-disabled={isDisabled}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        isCard && { backgroundColor: colors.surface },
        (pressed || isSelected) && { backgroundColor: colors.tint },
        isSelected && { borderColor: colors.focus },
      ]}
    >
      {icon && <IconTile name={icon} tone={tone} />}
      <View style={styles.names}>
        <AppText variant="bodyLead" color={isDisabled ? 'muted' : 'ink'}>
          {title}
        </AppText>
        {detailAmount ? (
          <AmountLine before={detail} amount={detailAmount} variant="detailCaption" color="muted" />
        ) : (
          detail && (
            <AppText variant="detailCaption" color="muted">
              {detail}
            </AppText>
          )
        )}
        {disabledReason && (
          <AppText variant="detailCaption" color="muted">
            {disabledReason}
          </AppText>
        )}
      </View>
      {!isDisabled && (
        <View style={[styles.mark, { borderColor: colors[isSelected ? 'focus' : 'border'] }]}>
          {isSelected && <View style={[styles.dot, { backgroundColor: colors.focus }]} />}
        </View>
      )}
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
    borderColor: 'transparent',
    borderRadius: radius.card,
    borderWidth: 2,
    marginHorizontal: margin.card,
    padding: gap.stack,
  },
  action: { paddingHorizontal: gap.inline },
  names: { flex: 1 },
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
