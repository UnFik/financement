import { useState } from 'react';
import { Button } from '@/components/Button';
import type { BillRow } from '@/features/bills/billViews';
import { t } from '@/i18n';
import { PaySheet } from './PaySheet';

export function LatePayButton({ bill, due }: BillRow) {
  const [isPaying, setPaying] = useState(false);
  return (
    <>
      <Button label={t('bills.paid')} onPress={() => setPaying(true)} isCompact />
      {isPaying && <PaySheet bill={bill} due={due} onClose={() => setPaying(false)} />}
    </>
  );
}
