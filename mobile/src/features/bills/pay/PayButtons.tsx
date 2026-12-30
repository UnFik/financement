import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { formatMoney } from '@/domain/money';
import type { BillRow } from '@/features/bills/billViews';
import { longDayText } from '@/features/bills/change/longDayText';
import { t } from '@/i18n';
import { PaySheet } from './PaySheet';

export function PayButtons({ bill, due }: BillRow) {
  const router = useRouter();
  const [payingKey, setPayingKey] = useState<string>();
  const openPart = () =>
    router.navigate({ pathname: '/bills/[id]/part', params: { id: bill.id, key: due.key } });

  if (due.isPartlyPaid && due.left) {
    return (
      <Button label={t('billPayment.rest', { amount: formatMoney(due.left) })} onPress={openPart} />
    );
  }
  return (
    <>
      <Button
        label={t('bills.paid')}
        accessibilityLabel={t('billPayment.paidLabel', {
          name: due.name,
          date: longDayText(due.date),
        })}
        onPress={() => setPayingKey(due.key)}
      />
      <Button label={t('billPayment.part')} variant="second" onPress={openPart} />
      {payingKey === due.key && (
        <PaySheet bill={bill} due={due} onClose={() => setPayingKey(undefined)} />
      )}
    </>
  );
}
