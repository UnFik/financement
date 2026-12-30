import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Line, Svg } from 'react-native-svg';
import { gap, inset, margin, radius, useTheme } from '@/theme';
import { AmountText } from './AmountText';
import { AppText } from './AppText';
import type { IconName } from './Icon';
import { IconTile, type IconTone } from './IconTile';
import { recordName, recordPicture, type RowRecord } from './RecordRow';
import { isLargeText } from '@/components/largeText';

export interface ReceiptValue {
  readonly label: string;
  readonly value: string;
}

interface ReceiptProps {
  record: RowRecord;
  picture?: { icon: IconName; tone: IconTone };
  amount: string;
  type: string;
  values: readonly ReceiptValue[];
  open?: { hint: string; onPress: () => void };
}

const CIRCLE = 76;
const NOTCH = 22;
const ONE_AMOUNT = /^\D{0,4}\d[\d.]*$/;
export function Receipt({ record, picture, amount, type, values, open }: ReceiptProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { icon, tone } = picture ?? recordPicture(record);
  const isLarge = isLargeText(fontScale);
  const canvas = { backgroundColor: colors.canvas };
  const content = (
    <>
      <View
        accessible={!open}
        accessibilityLabel={open ? undefined : [amount, recordName(record), type].join(', ')}
        style={styles.summary}
      >
        <View style={[styles.circle, canvas]}>
          <IconTile name={icon} tone={tone} />
        </View>
        <AppText variant="amountTotal" numberOfLines={1} adjustsFontSizeToFit>
          {amount}
        </AppText>
        <AppText variant="titleDialog" style={styles.center}>
          {recordName(record)}
        </AppText>
        <AppText variant="detailCaption" color="muted" style={styles.center}>
          {type}
        </AppText>
      </View>
      <View style={styles.tear}>
        <View style={[styles.notch, canvas]} />
        <Svg width="100%" height={2} style={styles.dashes}>
          <Line
            x1={0}
            y1={1}
            x2="100%"
            y2={1}
            stroke={colors.track}
            strokeWidth={1.5}
            strokeDasharray="8 6"
          />
        </Svg>
        <View style={[styles.notch, canvas]} />
      </View>
      <View style={styles.values}>
        {values.map(({ label, value }, index) => {
          const ValueText = ONE_AMOUNT.test(value) ? AmountText : AppText;
          return (
            <View
              key={`${index} ${label}`}
              accessible={!open}
              accessibilityLabel={open ? undefined : `${label}, ${value}`}
              style={[
                isLarge ? styles.stacked : styles.row,
                index > 0 && [styles.separator, { borderColor: colors.track }],
              ]}
            >
              <AppText color="muted">{label}</AppText>
              <ValueText variant="bodyLabel" style={!isLarge && styles.value}>
                {value}
              </ValueText>
            </View>
          );
        })}
      </View>
    </>
  );
  if (!open) {
    return <View style={[styles.receipt, { backgroundColor: colors.surface }]}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={open.hint}
      onPress={open.onPress}
      style={({ pressed }) => [
        styles.receipt,
        { backgroundColor: colors[pressed ? 'key' : 'surface'] },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  receipt: { borderRadius: radius.card },
  summary: {
    alignItems: 'center',
    gap: gap.inline,
    paddingHorizontal: margin.button,
    paddingTop: inset.page,
    paddingBottom: gap.inline,
  },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: CIRCLE / 2,
  },
  center: { textAlign: 'center' },
  tear: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -NOTCH / 2 },
  notch: { width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2 },
  dashes: { flex: 1, marginHorizontal: gap.inline },
  values: { paddingHorizontal: margin.button, paddingBottom: gap.inline },
  separator: { borderTopWidth: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: inset.row,
    paddingVertical: inset.row,
  },
  stacked: { gap: gap.inline, paddingVertical: inset.row },
  value: { flex: 1, textAlign: 'right' },
});
