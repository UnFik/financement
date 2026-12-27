import type { InputProblems } from '@/domain/records/inputError';
import { t } from '@/i18n';

export type ErrorTexts = Partial<Record<keyof InputProblems, string>>;

const amountTexts = {
  not_positive: 'recordEntry.errorAmount',
  too_large: 'recordEntry.errorAmountLarge',
} as const;

const nameTexts = {
  empty: 'recordEntry.errorName',
  too_long: 'recordEntry.errorNameLong',
  taken: 'recordEntry.errorName',
} as const;

export function errorTextsOf({
  amount,
  name,
  date,
  category,
  parts,
  wallet,
  destinationWallet,
  fee,
}: InputProblems): ErrorTexts {
  return {
    amount: amount && t(amountTexts[amount]),
    name: name && t(nameTexts[name]),
    date: date && t('recordEntry.dateText'),
    category: category && t('recordEntry.errorChoice'),
    parts: parts && t('recordEntry.errorParts'),
    wallet: wallet && t('recordEntry.errorChoice'),
    destinationWallet: destinationWallet && t('recordEntry.errorChoice'),
    fee: fee && t(amountTexts[fee]),
  };
}
