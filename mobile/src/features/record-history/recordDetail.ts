import { categoryNameOf } from '@/data/categories/builtInCategories';
import type { AdjustmentRecord, CategoryLabel, MoneyRecord, TransferRecord } from '@/data/types';
import { partsOf } from '@/domain/localDate';
import { addMoney, formatMoney, negateMoney } from '@/domain/money';
import { isCreditCard, toShownBalance } from '@/domain/wallets/walletType';
import { builtInCategoryNames, formatDate, t } from '@/i18n';

export interface DetailValue {
  readonly label: string;
  readonly value: string;
}

export interface RecordDetail {
  readonly amount: string;
  readonly type: string;
  readonly values: readonly DetailValue[];
  readonly note?: string;
}

export type OwnRecord = Exclude<MoneyRecord, { kind: 'fee' }>;

const ordinaryTexts = {
  up: 'wallets.adjustUp',
  down: 'wallets.adjustDown',
  recorded: 'wallets.adjustRecorded',
  real: 'wallets.adjustReal',
} as const;

const creditCardTexts = {
  up: 'wallets.adjustDownOwed',
  down: 'wallets.adjustUpOwed',
  recorded: 'wallets.adjustRecordedOwed',
  real: 'wallets.adjustRealOwed',
} as const;

export const nameOf = (category: CategoryLabel) => categoryNameOf(category, builtInCategoryNames);

export function recordDetail(record: OwnRecord): RecordDetail {
  const date = {
    label: t('recordHistory.date'),
    value: formatDate(partsOf(record.date), 'weekdayYear'),
  };
  const wallet = { label: t('recordHistory.wallet'), value: record.wallet.name };

  switch (record.kind) {
    case 'expense':
      return {
        amount: formatMoney(negateMoney(record.amount)),
        type: t('recordHistory.expense'),
        values: [date, wallet, categoryValue(record.category)],
      };
    case 'income':
      return {
        amount: formatMoney(record.amount, 'always'),
        type: t('recordHistory.income'),
        values: [date, wallet, categoryValue(record.category)],
      };
    case 'split':
      return {
        amount: formatMoney(negateMoney(record.amount)),
        type: t('recordHistory.splitType', { count: record.parts.length }),
        values: [
          date,
          wallet,
          ...record.parts.map(({ category, amount }) => ({
            label: nameOf(category),
            value: formatMoney(amount),
          })),
        ],
      };
    case 'transfer':
      return transferDetail(record, date);
    case 'adjustment':
      return adjustmentDetail(record, [date, wallet]);
  }
}

const categoryValue = (category: CategoryLabel): DetailValue => ({
  label: t('recordHistory.category'),
  value: nameOf(category),
});

function transferDetail(
  { amount, fee, wallet, destinationWallet }: TransferRecord,
  date: DetailValue,
): RecordDetail {
  const total =
    fee &&
    t('recordEntry.feeTotalFrom', {
      total: formatMoney(addMoney(amount, fee)),
      wallet: wallet.name,
    });
  return {
    amount: formatMoney(amount),
    type: t('recordEntry.typeTransfer'),
    values: [
      date,
      { label: t('recordEntry.source'), value: wallet.name },
      { label: t('recordEntry.destination'), value: destinationWallet.name },
      {
        label: t('recordEntry.feeTitle'),
        value: fee ? formatMoney(fee) : t('recordEntry.feeNone'),
      },
    ],
    note: total ? t('recordHistory.feeNote', { total }) : t('recordHistory.notCounted'),
  };
}

function adjustmentDetail(
  { amount, wallet: { type }, recordedBalance, realBalance }: AdjustmentRecord,
  values: readonly DetailValue[],
): RecordDetail {
  const texts = isCreditCard(type) ? creditCardTexts : ordinaryTexts;
  return {
    amount: formatMoney(amount, 'always'),
    type: t(amount.amount > 0 ? texts.up : texts.down),
    values: [
      ...values,
      { label: t(texts.recorded), value: formatMoney(toShownBalance(type, recordedBalance)) },
      { label: t(texts.real), value: formatMoney(toShownBalance(type, realBalance)) },
    ],
    note: t('recordHistory.notCounted'),
  };
}
