import { Fragment } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Line, Svg } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { IconTile } from '@/components/IconTile';
import { t } from '@/i18n';
import { gap, inset, margin, radius, useTheme } from '@/theme';
import { entryTypeLooks } from './entryTypes';
import { savedRecordView, type SavedEntry } from './savedRecord';

interface SavedReceiptProps {
  record: SavedEntry;
  onPress: () => void;
}

const CIRCLE = 76;
const NOTCH = 22;
const LARGE_TEXT = 1.3;

export function SavedReceipt({ record, onPress }: SavedReceiptProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { type, amount, icon, tone, values } = savedRecordView(record);
  const canvas = { backgroundColor: colors.canvas };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('recordEntry.savedOpen')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.receipt,
        { backgroundColor: colors[pressed ? 'key' : 'surface'] },
      ]}
    >
      <View style={styles.summary}>
        <View style={[styles.circle, canvas]}>
          <IconTile name={icon} tone={tone} />
        </View>
        <AppText variant="amountTotal" numberOfLines={1} adjustsFontSizeToFit>
          {amount}
        </AppText>
        <AppText variant="titleDialog" style={styles.center}>
          {record.name}
        </AppText>
        <AppText variant="detailCaption" color="muted">
          {t(entryTypeLooks[type].name)}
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
        {values.map(({ label, value }, index) => (
          <Fragment key={label}>
            {index > 0 && <View style={[styles.separator, { backgroundColor: colors.track }]} />}
            <View style={fontScale >= LARGE_TEXT ? styles.stacked : styles.row}>
              <AppText color="muted">{label}</AppText>
              <AppText
                variant="bodyLabel"
                style={fontScale < LARGE_TEXT && [styles.value, styles.right]}
              >
                {value}
              </AppText>
            </View>
          </Fragment>
        ))}
      </View>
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
  separator: { height: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: inset.row,
    paddingVertical: inset.row,
  },
  stacked: { gap: gap.inline, paddingVertical: inset.row },
  value: { flex: 1 },
  right: { textAlign: 'right' },
});
