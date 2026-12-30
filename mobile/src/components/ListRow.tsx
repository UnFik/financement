import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { gap, inset, margin, radius, touchTarget, useTheme, type ColorName } from '@/theme';
import { AmountLine, AmountText } from './AmountText';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { IconTile, type IconTone } from './IconTile';
import { Mark } from './Mark';
import { isLargeText } from '@/components/largeText';

interface ListRowProps {
  title: string;
  detail?: string;
  detailAmount?: string;
  detailColor?: ColorName;
  mark?: string;
  amount?: string;
  amountColor?: ColorName;
  icon?: IconName;
  tone?: IconTone;
  action?: string;
  hasArrow?: boolean;
  accessibilityLabel?: string;
  onPress?: () => void;
}

export function ListRow({
  title,
  detail,
  detailAmount,
  detailColor = 'muted',
  mark,
  amount,
  amountColor = 'ink',
  icon,
  tone,
  action,
  hasArrow = false,
  accessibilityLabel,
  onPress,
}: ListRowProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const line = [detail, detailAmount].filter(Boolean).join(' · ');
  const label =
    accessibilityLabel ?? [title, mark ?? line, amount, action].filter(Boolean).join(', ');
  const isStacked = isLargeText(fontScale);

  const content = (
    <>
      {icon && <IconTile name={icon} tone={tone} />}
      <View style={[styles.texts, !isStacked && styles.sideBySide]}>
        <View style={!isStacked && styles.names}>
          <AppText variant="bodyLead">{title}</AppText>
          {mark && <Mark text={mark} />}
          {detailAmount && !mark ? (
            <AmountLine
              before={detail}
              amount={detailAmount}
              variant="detailCaption"
              color={detailColor}
            />
          ) : (
            detail &&
            !mark && (
              <AppText variant="detailCaption" color={detailColor}>
                {detail}
              </AppText>
            )
          )}
        </View>
        {amount && (
          <AmountText variant="detailValue" color={amountColor} style={!isStacked && styles.amount}>
            {amount}
          </AmountText>
        )}
        {action && (
          <AppText variant="detailStrong" color="focus">
            {action}
          </AppText>
        )}
      </View>
      {hasArrow && <Icon name="forward" color={action ? 'focus' : 'muted'} />}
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
  amount: { flexShrink: 0, maxWidth: '70%', textAlign: 'right' },
});
