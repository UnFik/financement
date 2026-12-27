import { useState } from 'react';
import { Keyboard } from 'react-native';
import { FeeSheet, type TransferFeeProps } from '@/components/FeeSheet';
import { SelectField } from '@/components/SelectField';
import { formatMoney } from '@/domain/money';
import { t } from '@/i18n';

interface ChangeFeeProps extends TransferFeeProps {
  error?: string;
}

export function ChangeFee({ error, ...feeProps }: ChangeFeeProps) {
  const { fee } = feeProps;
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <SelectField
        label={t('recordEntry.feeTitle')}
        icon="fee"
        tone="mint"
        value={fee ? formatMoney(fee) : undefined}
        placeholder={t('recordEntry.feeNone')}
        error={error}
        onPress={() => {
          Keyboard.dismiss();
          setIsOpen(true);
        }}
      />
      <FeeSheet {...feeProps} isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
