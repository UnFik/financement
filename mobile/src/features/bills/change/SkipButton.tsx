import { useRouter } from 'expo-router';
import { Button } from '@/components/Button';
import { SaveFailed } from '@/components/SaveFailed';
import type { BillRow } from '@/features/bills/billViews';
import { useSkipBillDue } from '@/hooks/queries/useBills';
import { t } from '@/i18n';

export function SkipButton({ bill, due }: BillRow) {
  const router = useRouter();
  const skipping = useSkipBillDue();
  const isInstallment = due.kind === 'monthly' && bill.values.payments !== null;
  if (isInstallment || due.payments.length > 0) return null;
  const skip = () => {
    router.setParams({ restored: undefined });
    skipping.send({ billId: bill.id, key: due.key });
  };
  return (
    <>
      <Button
        label={t('billChange.skip')}
        variant="text"
        isBusy={skipping.isPending}
        onPress={skip}
      />
      <SaveFailed error={skipping.error} onRetry={skip} onClose={skipping.reset} />
    </>
  );
}
