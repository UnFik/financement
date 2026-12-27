import type { InputProblems } from '@/domain/records/inputError';
import type { EntryType } from '@/domain/records/recordType';
import { t } from '@/i18n';

export type ErrorTexts = Partial<Record<keyof InputProblems, string>>;

const amountTexts = {
  not_positive: 'recordEntry.errorAmount',
  too_large: 'recordEntry.errorAmountLarge',
} as const;

const emptyNameTexts = {
  expense: 'recordEntry.errorNameExpense',
  income: 'recordEntry.errorNameIncome',
  transfer: 'recordEntry.errorNameTransfer',
} as const;

export const emptyNameText = (type: EntryType) => t(emptyNameTexts[type]);

export function errorTextsOf(problems: InputProblems, type: EntryType): ErrorTexts {
  const { amount, name, date, category, parts, wallet, destinationWallet, fee } = problems;
  return {
    amount: amount && t(amountTexts[amount]),
    name: name && (name === 'too_long' ? t('recordEntry.errorNameLong') : emptyNameText(type)),
    date: date && t('recordEntry.dateText'),
    category: category && t('recordEntry.errorChoice'),
    parts: parts && t('recordEntry.errorParts'),
    wallet: wallet && t('recordEntry.errorChoice'),
    destinationWallet: destinationWallet && t('recordEntry.errorChoice'),
    fee: fee && t(amountTexts[fee]),
  };
}
