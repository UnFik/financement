import { recordName } from '@/components/RecordRow';
import { formatMoney, negateMoney, subtractMoney, type Money } from '@/domain/money';
import { t } from '@/i18n';
import type { OwnRecord } from './recordDetail';

export function deleteQuestion(record: OwnRecord, refunded?: Money) {
  return {
    question: questionOf(record),
    effect:
      refunded && refunded.amount > 0
        ? refundedEffect(record, refunded)
        : t('recordHistory.deleteRestorable', { effect: effectOf(record) }),
  };
}

function refundedEffect({ amount, wallet: { name } }: OwnRecord, refunded: Money): string {
  const net = subtractMoney(amount, refunded);
  const balance =
    net.amount === 0
      ? t('recordHistory.refundWithExpenseSame', { wallet: name })
      : t(
          net.amount > 0
            ? 'recordHistory.refundWithExpenseAdds'
            : 'recordHistory.refundWithExpenseTakes',
          { wallet: name, amount: formatMoney(net.amount > 0 ? net : negateMoney(net)) },
        );
  return t('recordHistory.refundWithExpense', { amount: formatMoney(refunded), balance });
}

function questionOf(record: OwnRecord): string {
  if (record.kind === 'adjustment') return t('recordHistory.deleteQuestionAdjustment');
  const name = recordName(record);
  return record.kind === 'transfer'
    ? t('recordHistory.deleteQuestionTransfer', { name })
    : t('recordHistory.deleteQuestion', { name });
}

function effectOf(record: OwnRecord): string {
  const amount = formatMoney(record.amount, 'never');
  const wallet = record.wallet.name;
  if (record.kind === 'transfer') {
    const sides = { amount, source: wallet, destination: record.destinationWallet.name };
    return record.fee
      ? t('recordHistory.deleteTransferFee', { ...sides, fee: formatMoney(record.fee) })
      : t('recordHistory.deleteTransfer', sides);
  }
  const wasAdded =
    record.kind === 'income' || (record.kind === 'adjustment' && record.amount.amount > 0);
  return t(wasAdded ? 'recordHistory.deleteTakes' : 'recordHistory.deleteReturns', {
    amount,
    wallet,
  });
}
