import { EmptyState } from '@/components/EmptyState';
import { t } from '@/i18n';
import type { BillData } from '@/domain/bills/billDues';
import type { DueState } from '@/domain/bills/dueStates';

interface EmptyHistoryProps {
  readonly bill: BillData;
  readonly due: DueState | undefined;
}

export function EmptyHistory(_: EmptyHistoryProps) {
  return (
    <EmptyState
      title={t('bills.historyEmptyTitle')}
      text={t('bills.historyEmptyText')}
      action={{ label: t('bills.recordPayment'), onPress: () => {} }}
    />
  );
}
