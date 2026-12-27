import { addMoney, formatMoney, zeroMoney, type Money } from '@/domain/money';
import { t } from '@/i18n';
import { AmountSheet } from './AmountSheet';

export interface TransferFeeProps {
  fee: Money | null;
  amount: Money;
  walletName: string;
  categoryName: string;
  onChange: (fee: Money | null) => void;
}

interface FeeSheetProps extends TransferFeeProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FeeSheet({
  isOpen,
  fee,
  amount,
  walletName,
  categoryName,
  onChange,
  onClose,
}: FeeSheetProps) {
  const save = (next: Money | null) => {
    onClose();
    onChange(next && next.amount > 0 ? next : null);
  };
  const textsFor = (draft: Money) => {
    const category = t('recordEntry.feeCategory', { category: categoryName });
    const total = totalWithFee(amount, draft);
    return total
      ? [category, t('recordEntry.feeTotalFrom', { total, wallet: walletName })]
      : [category];
  };
  return (
    <AmountSheet
      isOpen={isOpen}
      title={t('recordEntry.feeTitle')}
      value={fee ?? zeroMoney}
      textsFor={textsFor}
      remove={fee ? { label: t('recordEntry.feeDelete'), onPress: () => save(null) } : undefined}
      onSave={save}
      onClose={onClose}
    />
  );
}

export const totalWithFee = (amount: Money, fee: Money) =>
  amount.amount > 0 && fee.amount > 0 ? formatMoney(addMoney(amount, fee)) : null;
