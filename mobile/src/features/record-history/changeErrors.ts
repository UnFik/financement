import type { AmountProblem, InputProblems } from '@/domain/records/inputError';
import { t } from '@/i18n';

const amountTexts = {
  not_positive: 'recordEntry.errorAmount',
  too_large: 'recordEntry.errorAmountLarge',
} as const satisfies Record<AmountProblem, string>;

export const changeErrors = ({ amount, name, date, parts, fee }: InputProblems) => ({
  amount: amount && t(amountTexts[amount]),
  name: name && t(name === 'too_long' ? 'recordEntry.errorNameLong' : 'recordEntry.errorName'),
  date: date && t('recordEntry.dateText'),
  fee: fee && t(amountTexts[fee]),
  parts: parts && t('recordEntry.errorParts'),
});
