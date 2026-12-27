import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Line, Svg } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { IconTile } from '@/components/IconTile';
import { recordName, recordPicture } from '@/components/RecordRow';
import type { MoneyRecord } from '@/data/types';
import { gap, inset, margin, radius, useTheme } from '@/theme';
import type { RecordDetail } from './recordDetail';

interface DetailReceiptProps {
  record: MoneyRecord;
  detail: RecordDetail;
}

const CIRCLE = 76;
const NOTCH = 22;
const LARGE_TEXT = 1.3;

export function DetailReceipt({ record, detail }: DetailReceiptProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { icon, tone } = recordPicture(record);
  const isLarge = fontScale >= LARGE_TEXT;
  const canvas = { backgroundColor: colors.canvas };
  return (
    <View style={[styles.receipt, { backgroundColor: colors.surface }]}>
      <View style={styles.summary}>
        <View style={[styles.circle, canvas]}>
          <IconTile name={icon} tone={tone} />
        </View>
        <AppText variant="amountTotal" numberOfLines={1} adjustsFontSizeToFit>
          {detail.amount}
        </AppText>
        <AppText variant="titleDialog" style={styles.center}>
          {recordName(record)}
        </AppText>
        <AppText variant="detailCaption" color="muted" style={styles.center}>
          {detail.type}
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
        {detail.values.map(({ label, value }, index) => (
          <View
            key={`${index} ${label}`}
            accessible
            accessibilityLabel={`${label}, ${value}`}
            style={[
              isLarge ? styles.stacked : styles.row,
              index > 0 && [styles.separator, { borderColor: colors.track }],
            ]}
          >
            <AppText color="muted">{label}</AppText>
            <AppText variant="bodyLabel" style={!isLarge && styles.value}>
              {value}
            </AppText>
          </View>
        ))}
      </View>
    </View>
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
