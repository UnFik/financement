import { Button } from '@/components/Button';
import { t } from '@/i18n';
import type { BillRow } from '@/features/bills/billViews';

export function LatePayButton(_: BillRow) {
  return <Button label={t('bills.paid')} onPress={() => {}} isCompact />;
}
