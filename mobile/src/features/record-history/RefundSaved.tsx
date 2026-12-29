import { useLocalSearchParams, useRouter } from 'expo-router';
import { Notice } from '@/components/Notice';
import type { ExpenseRefund } from '@/data/records/refunds';
import { formatMoney } from '@/domain/money';
import { t } from '@/i18n';

interface RefundSavedProps {
  wallet: string;
  refunds: readonly ExpenseRefund[];
}

export function RefundSaved({ wallet, refunds }: RefundSavedProps) {
  const router = useRouter();
  const { refunded, revived } = useLocalSearchParams<{ refunded?: string; revived?: string }>();
  const saved = refunds.find(({ id }) => id === refunded);
  if (!saved) return null;
  return (
    <Notice
      kind="success"
      title={t('recordHistory.refundSaved')}
      text={
        revived
          ? t('recordHistory.refundSavedActive', { name: wallet })
          : t('recordHistory.refundSavedText', { amount: formatMoney(saved.amount), wallet })
      }
      action={{
        label: t('common.close'),
        onPress: () => router.setParams({ refunded: undefined, revived: undefined }),
      }}
    />
  );
}
