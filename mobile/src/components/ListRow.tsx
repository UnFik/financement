import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { gap, inset, margin, radius, touchTarget, useTheme, type ColorName } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { IconTile, type IconTone } from './IconTile';

interface ListRowProps {
  title: string;
  detail?: string;
  detailColor?: ColorName;
  amount?: string;
  amountColor?: ColorName;
  icon?: IconName;
  tone?: IconTone;
  hasArrow?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}

const LARGE_TEXT = 1.3;

export function ListRow({
  title,
  detail,
  detailColor = 'muted',
  amount,
  amountColor = 'ink',
  icon,
  tone,
  hasArrow = false,
  accessibilityLabel,
  onPress,
}: ListRowProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const label = accessibilityLabel ?? [title, detail, amount].filter(Boolean).join(', ');
  const isStacked = fontScale >= LARGE_TEXT;

  const content = (
    <>
      {icon && <IconTile name={icon} tone={tone} />}
      <View style={[styles.texts, !isStacked && styles.sideBySide]}>
        <View style={!isStacked && styles.names}>
          <AppText variant="bodyLead">{title}</AppText>
          {detail && (
            <AppText variant="detailCaption" color={detailColor}>
              {detail}
            </AppText>
          )}
        </View>
        {amount && (
          <AppText variant="detailValue" color={amountColor} style={!isStacked && styles.amount}>
            {amount}
          </AppText>
        )}
      </View>
      {hasArrow && <Icon name="forward" color="muted" />}
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} style={styles.row}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.tint }]}
    >
      {content}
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
  sideBySide: { flexDirection: 'row', alignItems: 'center', gap: inset.row },
  names: { flex: 1 },
  amount: { flexShrink: 0, maxWidth: '60%', textAlign: 'right' },
});
