import { useState } from 'react';
import { Keyboard } from 'react-native';
import { AmountSheet } from '@/components/AmountSheet';
import { SelectField } from '@/components/SelectField';
import type { TransferFeeProps } from '@/components/TransferFee';
import { addMoney, formatMoney, zeroMoney, type Money } from '@/domain/money';
import { t } from '@/i18n';

interface ChangeFeeProps extends TransferFeeProps {
  error?: string;
}

export function ChangeFee({
  fee,
  amount,
  walletName,
  categoryName,
  error,
  onChange,
}: ChangeFeeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const title = t('recordEntry.feeTitle');
  const save = (next: Money | null) => {
    setIsOpen(false);
    onChange(next && next.amount > 0 ? next : null);
  };
  const textsFor = (draft: Money) => {
    const category = t('recordEntry.feeCategory', { category: categoryName });
    if (amount.amount <= 0 || draft.amount <= 0) return [category];
    const total = formatMoney(addMoney(amount, draft));
    return [category, t('recordEntry.feeTotalFrom', { total, wallet: walletName })];
  };
  return (
    <>
      <SelectField
        label={title}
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
      <AmountSheet
        isOpen={isOpen}
        title={title}
        value={fee ?? zeroMoney}
        textsFor={textsFor}
        remove={fee ? { label: t('recordEntry.feeDelete'), onPress: () => save(null) } : undefined}
        onSave={save}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}
