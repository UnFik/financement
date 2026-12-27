import { recordName } from '@/components/RecordRow';
import { formatMoney } from '@/domain/money';
import { t } from '@/i18n';
import type { OwnRecord } from './recordDetail';

export function deleteQuestion(record: OwnRecord) {
  return {
    question: questionOf(record),
    effect: t('recordHistory.deleteRestorable', { effect: effectOf(record) }),
  };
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
