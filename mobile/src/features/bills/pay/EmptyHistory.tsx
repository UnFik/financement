import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import type { BillData } from '@/domain/bills/billDues';
import type { DueState } from '@/domain/bills/dueStates';
import { t } from '@/i18n';
import { gap, margin } from '@/theme';
import { PaySheet } from './PaySheet';

interface EmptyHistoryProps {
  readonly bill: BillData;
  readonly due: DueState | undefined;
}

export function EmptyHistory({ bill, due }: EmptyHistoryProps) {
  const [payingKey, setPayingKey] = useState<string>();
  if (!due || due.isPaid) {
    return (
      <View style={styles.texts}>
        <AppText variant="bodyLead">{t('bills.historyEmptyTitle')}</AppText>
        <AppText variant="detailCaption" color="muted">
          {t('bills.historyEmptyText')}
        </AppText>
      </View>
    );
  }
  return (
    <>
      <EmptyState
        title={t('bills.historyEmptyTitle')}
        text={t('bills.historyEmptyText')}
        action={{ label: t('bills.recordPayment'), onPress: () => setPayingKey(due.key) }}
      />
      {payingKey === due.key && (
        <PaySheet bill={bill} due={due} onClose={() => setPayingKey(undefined)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  texts: { gap: gap.inline, paddingHorizontal: margin.row },
});
