import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { IconTile } from '@/components/IconTile';
import { recordName, recordPicture } from '@/components/RecordRow';
import type { DeletedRecord } from '@/data/records/trash';
import { partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, negateMoney } from '@/domain/money';
import { formatDay, t } from '@/i18n';
import { gap, inset, margin, radius, touchTarget, useTheme } from '@/theme';

interface TrashRowProps {
  deleted: DeletedRecord;
  today: LocalDate;
  isDisabled: boolean;
  onRestore: () => void;
}

const LARGE_TEXT = 1.3;

export function TrashRow({ deleted, today, isDisabled, onRestore }: TrashRowProps) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { icon, tone } = recordPicture(deleted.record);
  const name = recordName(deleted.record);
  const detail = detailOf(deleted, today);
  const daysLeft = t('trash.daysLeft', { count: deleted.daysLeft });
  const isStacked = fontScale >= LARGE_TEXT;
  return (
    <View style={[styles.row, isStacked && styles.stacked]}>
      <View
        accessible
        accessibilityLabel={[name, detail, daysLeft].join(', ')}
        style={[styles.record, !isStacked && styles.beside]}
      >
        <IconTile name={icon} tone={tone} />
        <View style={styles.beside}>
          <AppText variant="bodyLead">{name}</AppText>
          <AppText variant="detailCaption" color="muted">
            {detail}
          </AppText>
          <AppText variant="detailCaption" color="muted">
            {daysLeft}
          </AppText>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('trash.restoreRecord', { name })}
        accessibilityState={{ disabled: isDisabled }}
        disabled={isDisabled}
        onPress={onRestore}
        style={({ pressed }) => [
          styles.restore,
          { backgroundColor: colors[pressed ? 'tint' : 'surface'] },
        ]}
      >
        <AppText variant="bodyLabel">{t('trash.restore')}</AppText>
      </Pressable>
    </View>
  );
}

function detailOf({ record, deletedDate }: DeletedRecord, today: LocalDate): string {
  const isExpense = record.kind === 'expense' || record.kind === 'split';
  const amount = formatMoney(
    isExpense ? negateMoney(record.amount) : record.amount,
    record.kind === 'transfer' ? 'never' : 'always',
  );
  if (record.kind === 'split') return t('trash.withParts', { amount, count: record.parts.length });
  if (record.kind === 'transfer' && record.fee) {
    return t('trash.withFee', { amount, fee: formatMoney(record.fee) });
  }
  return t('trash.withDate', {
    amount,
    date: formatDay(partsOf(deletedDate), partsOf(today), 'dayMonth'),
  });
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    paddingHorizontal: margin.button,
    paddingVertical: gap.stack,
  },
  stacked: { flexDirection: 'column', alignItems: 'stretch' },
  record: { flexDirection: 'row', alignItems: 'center', gap: gap.stack },
  beside: { flex: 1 },
  restore: {
    minHeight: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.choice,
    paddingHorizontal: inset.row,
    paddingVertical: gap.inline,
  },
});
